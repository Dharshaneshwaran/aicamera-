from time import monotonic

from app.api.behavior_live import MultiPersonPoseTracker


def test_multi_person_tracking_creates_and_preserves_distinct_ids():
    tracker = MultiPersonPoseTracker()
    first_boxes = [
        ((20.0, 30.0, 140.0, 300.0), 0.95),
        ((180.0, 40.0, 300.0, 310.0), 0.91),
        ((340.0, 50.0, 450.0, 290.0), 0.88),
    ]
    now = monotonic()
    first = tracker._assign_tracks(first_boxes, now)
    second = tracker._assign_tracks(
        [
            ((24.0, 32.0, 144.0, 302.0), 0.95),
            ((184.0, 42.0, 304.0, 312.0), 0.91),
            ((344.0, 52.0, 454.0, 292.0), 0.88),
        ],
        now + 0.1,
    )

    assert [track.track_id for track, _, _ in first] == [1, 2, 3]
    assert [track.track_id for track, _, _ in second] == [1, 2, 3]
    tracker.pose.close()
