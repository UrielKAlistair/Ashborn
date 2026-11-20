package dev.ashborn.app;

import static org.junit.Assert.assertEquals;

import java.util.List;
import org.junit.Test;

// When the background refresh wakes next (before each ring), how long its requests may wait, and when it renews its access token
public class RefreshWakeTest {
    private static final long NOW = 1_800_000_000_000L;

    private static final long MINUTE = 60_000L;

    @Test
    public void wakesFifteenMinutesBeforeTheNextRing() {
        assertEquals(NOW + 45 * MINUTE, RefreshWake.nextWake(NOW, List.of(NOW + 60 * MINUTE, NOW + 120 * MINUTE)));
    }

    // A ring too near for a wake before it is passed over for the one after
    @Test
    public void aRingTooNearIsPassedOver() {
        assertEquals(NOW + 105 * MINUTE, RefreshWake.nextWake(NOW, List.of(NOW + 10 * MINUTE, NOW + 120 * MINUTE)));
    }

    @Test
    public void noWakeWithNoRingAhead() {
        assertEquals(0, RefreshWake.nextWake(NOW, List.of()));
        assertEquals(0, RefreshWake.nextWake(NOW, List.of(NOW + 5 * MINUTE)));
    }

    // The refresh stays out of a ring's way: going, fired but not yet ringing, or due within a minute
    @Test
    public void noRefreshWhileARingIsGoing() {
        assertEquals(true, RefreshWake.ringNear(true, 0, 0, NOW));
    }

    @Test
    public void noRefreshJustAfterAnAlarmFired() {
        assertEquals(true, RefreshWake.ringNear(false, NOW - 30_000, 0, NOW));
    }

    @Test
    public void noRefreshJustBeforeARingIsDue() {
        assertEquals(true, RefreshWake.ringNear(false, 0, NOW + 30_000, NOW));
    }

    @Test
    public void aRefreshWhenNoRingIsNear() {
        assertEquals(false, RefreshWake.ringNear(false, NOW - 5 * 60_000, NOW + 5 * 60_000, NOW));
        assertEquals(false, RefreshWake.ringNear(false, 0, 0, NOW));
    }

    @Test
    public void aRequestWaitsItsFullTimeoutWithoutADeadline() {
        assertEquals(15_000, AlarmRefreshWorker.timeout(Long.MAX_VALUE, NOW));
    }

    // Its connect and read timeouts together end by the deadline
    @Test
    public void aRequestWaitsOnlyUntilTheDeadline() {
        assertEquals(2_000, AlarmRefreshWorker.timeout(NOW + 4_000, NOW));
    }

    @Test
    public void pastTheDeadlineARequestIsNotMade() {
        assertEquals(0, AlarmRefreshWorker.timeout(NOW - 1, NOW));
    }

    // The access token is reused until five minutes before it expires; an unknown expiry renews it
    @Test
    public void anAccessTokenWithTimeLeftIsReused() {
        assertEquals(false, AlarmRefreshWorker.needsRenewing(NOW + 30 * 60_000L, NOW));
    }

    @Test
    public void anAccessTokenNearItsExpiryIsRenewed() {
        assertEquals(true, AlarmRefreshWorker.needsRenewing(NOW + 4 * 60_000L, NOW));
    }

    @Test
    public void anAccessTokenOfUnknownExpiryIsRenewed() {
        assertEquals(true, AlarmRefreshWorker.needsRenewing(0, NOW));
    }
}
