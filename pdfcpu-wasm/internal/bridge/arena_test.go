package bridge

import "testing"

func TestBufferArenaReuseAndHighWaterMark(t *testing.T) {
	arena := NewBufferArena()

	if cap(arena.inBuf) != InitialSlabCap {
		t.Fatalf("expected initial inBuf cap %d, got %d", InitialSlabCap, cap(arena.inBuf))
	}

	// Acquiring <= InitialSlabCap reuses pre-allocated backing array
	s1 := arena.AcquireInput(1024)
	if len(s1) != 1024 || cap(s1) != InitialSlabCap {
		t.Fatalf("unexpected slice shape len=%d cap=%d", len(s1), cap(s1))
	}
	ptr1 := &s1[0]

	arena.Release()
	s2 := arena.AcquireInput(2048)
	if &s2[0] != ptr1 {
		t.Fatal("expected small AcquireInput after Release to reuse the same slab backing array")
	}

	// Acquiring > MaxRetainedCap grows temporarily and is reclaimed on Release
	huge := MaxRetainedCap + 1024
	s3 := arena.AcquireInput(huge)
	if len(s3) != huge || cap(s3) < huge {
		t.Fatalf("expected huge allocation >= %d, got cap=%d", huge, cap(s3))
	}

	out := arena.PrepareOut(MaxRetainedCap + 2048)
	if out.Cap() < MaxRetainedCap+2048 {
		t.Fatalf("expected outBuf to grow >= %d, got %d", MaxRetainedCap+2048, out.Cap())
	}

	arena.Release()
	if cap(arena.inBuf) != InitialSlabCap {
		t.Fatalf("expected oversized inBuf to be reclaimed to %d, got %d", InitialSlabCap, cap(arena.inBuf))
	}
	if arena.outBuf.Cap() > MaxRetainedCap {
		t.Fatalf("expected oversized outBuf to be reclaimed <= %d, got %d", MaxRetainedCap, arena.outBuf.Cap())
	}
}
