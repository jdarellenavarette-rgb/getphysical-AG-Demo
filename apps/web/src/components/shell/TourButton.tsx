"use client";

import { Compass } from "lucide-react";
import { TOUR_START_EVENT } from "../../lib/tour";
import { Button } from "../ui/button";

/** Starts the tour again from wherever the person is. */
export function TourButton() {
  return (
    <Button variant="secondary" size="sm" onClick={() => window.dispatchEvent(new Event(TOUR_START_EVENT))}>
      <Compass size={16} aria-hidden />
      Take the tour
    </Button>
  );
}
