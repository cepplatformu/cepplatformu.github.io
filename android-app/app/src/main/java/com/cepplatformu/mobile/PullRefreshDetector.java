package com.cepplatformu.mobile;

/** Counts distinct completed downward gestures, with a timeout between each. */
final class PullRefreshDetector {
    private static final long MAX_GAP_MS = 4000L;
    private int count;
    private long previous = Long.MIN_VALUE;
    int record(long completedAt) {
        if (previous == Long.MIN_VALUE || completedAt < previous
                || completedAt - previous > MAX_GAP_MS) count = 0;
        previous = completedAt;
        return ++count;
    }
    void reset() {
        count = 0;
        previous = Long.MIN_VALUE;
    }
}
