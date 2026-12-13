from datetime import timedelta

from sqlmodel import Session, select

from . import config
from .models import Fix, Media, Review, Unlock, User, Venue, iso, utcnow
from .services import fixes, score
from .services.i18n import t
from .services.verification import TRUSTED_SOURCES


def url(name: str) -> str:
    return f"/uploads/{name}"


def is_fresh(media: Media, review: Review | None) -> bool:
    """Свежий проверенный контент — то, что открывается за поинты."""
    return (
        review is not None
        and review.status == "verified"
        and media.source in TRUSTED_SOURCES
        and utcnow() - media.taken_at <= timedelta(hours=config.FRESH_HOURS)
    )


class VenueContext:
    def __init__(self, session: Session, venue: Venue, user: User | None, see_all: bool = False):
        self.venue, self.user = venue, user
        self.reviews = session.exec(
            select(Review).where(Review.venue_id == venue.id).order_by(Review.created_at.desc(), Review.id.desc())
        ).all()
        self.by_id = {r.id: r for r in self.reviews}
        self.media = session.exec(select(Media).where(Media.venue_id == venue.id).order_by(Media.id)).all()
        self.fixes = session.exec(select(Fix).where(Fix.venue_id == venue.id).order_by(Fix.id)).all()
        self.unlocked = see_all or (user is not None and session.get(Unlock, (user.id, venue.id)) is not None)

    def locked(self, media: Media) -> bool:
        review = self.by_id.get(media.review_id)
        own = review is not None and self.user is not None and review.user_id == self.user.id
        return is_fresh(media, review) and not (own or self.unlocked)

    def media_json(self, media: Media) -> dict:
        locked = self.locked(media)
        return {
            "id": media.id,
            "kind": media.kind,
            "source": media.source,
            "locked": locked,
            "url": None if locked else url(media.file),
            "preview_url": url(media.preview if locked else (media.poster or media.file) if media.kind == "video" else media.file),
            "taken_at": iso(media.taken_at),
        }

    def review_json(self, review: Review) -> dict:
        expenses = review.expenses or None
        total = sum(v for k, v in (expenses or {}).items() if k not in ("adults", "kids"))
        return {
            "id": review.id,
            "venue_id": review.venue_id,
            "venue_name": t(self.venue.name),
            "author": t(review.author),
            "own": self.user is not None and review.user_id == self.user.id,
            "text": t(review.text) if review.is_seed else review.text,
            "status": review.status,
            "created_at": iso(review.created_at),
            "media": [self.media_json(m) for m in self.media if m.review_id == review.id],
            "expenses": expenses,
            "total_spent": total,
        }

    def tags(self) -> list[dict]:
        """Счётчик = демо-база + упоминания в текстах отзывов, прошедших проверку."""
        texts = [r.text for r in self.reviews if r.status != "unverified"]
        by_tag = {f.tag: f for f in self.fixes}
        out = []
        for tag in self.venue.data["tags"]:
            fix = by_tag.get(tag["label"])
            out.append({
                "key": tag["label"], "label": t(tag["label"]), "tone": tag["tone"],
                "count": tag["count"] + fixes.mentions(tag["label"], texts),
                "fix": fix and {"status": fix.status, "photo_url": url(fix.photo), "confirmations": fix.confirmations},
            })
        return out

    def summary(self) -> dict:
        v = self.venue
        parts = score.parts(v.gap_match, v.visits_score, v.price_score, v.last_check_at, utcnow())
        fresh = [m for m in self.media if is_fresh(m, self.by_id.get(m.review_id))]
        return {
            "id": v.id, "slug": v.slug, "name": t(v.name), "area": t(v.area), "kind": t(v.kind), "lat": v.lat, "lon": v.lon,
            "cover_url": url(v.cover_file), "drive_min": v.drive_min,
            "features": {"pool": v.pool, "kids": v.kids, "topchan": v.topchan, "lake": v.lake},
            "price_advertised": v.price_advertised, "price_real": v.price_real, "families_count": v.families_count,
            "score": score.trust_score(parts), "checks_count": v.checks_count, "last_check_at": iso(v.last_check_at),
            "gap_match": v.gap_match, "crowd": v.crowd,
            "fixed": [fixes.line(f) for f in self.fixes if f.status == "confirmed"], "arrive_before": v.arrive_before,
            "statuses": {k: {**s, "label": t(s["label"])} for k, s in v.data["statuses"].items()}, "fresh_count": len(fresh), "unlocked": self.unlocked,
        }

    def detail(self) -> dict:
        v = self.venue
        fresh = [m for m in self.media if is_fresh(m, self.by_id.get(m.review_id))]
        fresh.sort(key=lambda m: (m.taken_at, m.id), reverse=True)
        fresh.sort(key=lambda m: not (self.user and self.by_id[m.review_id].user_id == self.user.id))  # свои — первыми
        archive = sorted((m for m in self.media if m.source == "archive"), key=lambda m: m.taken_at, reverse=True)
        return {
            **self.summary(),
            "score_parts": score.parts(v.gap_match, v.visits_score, v.price_score, v.last_check_at, utcnow()),
            "ad_url": url(v.ad_file),
            "visitor_url": url(v.visitor_file),
            "price_breakdown": [{**b, "label": t(b["label"])} for b in v.data["price_breakdown"]],
            "forecast": v.data["forecast"],
            "tags": self.tags(),
            "rejected_count": sum(1 for r in self.reviews if r.status == "unverified"),
            "score_history": [{**x, "label": t(x["label"])} for x in v.data["score_history"]],
            "archive": [{"id": m.id, "url": url(m.file), "taken_at": iso(m.taken_at)} for m in archive],
            "fresh": [self.media_json(m) for m in fresh],
            "reviews": [self.review_json(r) for r in self.reviews],
        }
