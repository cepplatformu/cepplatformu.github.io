package com.cepplatformu.mobile;
public final class PullRefreshDetectorTest {
 public static void main(String[] args) {
  PullRefreshDetector detector = new PullRefreshDetector();
  if (detector.record(100) != 1 || detector.record(700) != 2 || detector.record(1300) != 3)
      throw new AssertionError("Three pulls");
  detector.reset();
  if (detector.record(2000) != 1 || detector.record(6100) != 1 || detector.record(6500) != 2)
      throw new AssertionError("Gesture timeout");
  detector.reset();
  if (detector.record(10000) != 1) throw new AssertionError("Gesture reset");
  System.out.println("Triple pull detector passed.");
 }
}
