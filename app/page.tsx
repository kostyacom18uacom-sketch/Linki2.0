"use client";

import { useState, useCallback } from "react";
import { Toolbar } from "@/components/canvas/Toolbar";
import { Canvas } from "@/components/canvas/Canvas";
import { LeftPanel } from "@/components/layout/LeftPanel";
import { RightPanel } from "@/components/layout/RightPanel";
import { ThreeColumnShell } from "@/components/layout/ThreeColumnShell";
import { SlideCarousel } from "@/components/carousel/SlideCarousel";
import { ToastContainer } from "@/components/ui/Toast";

export default function HomePage() {
  const [isValid, setIsValid] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const handleValidation = useCallback((valid: boolean, msg?: string) => {
    setIsValid(valid);
    setErrorMessage(msg);
  }, []);

  return (
    <>
      <ThreeColumnShell
        left={<LeftPanel />}
        center={
          <>
            <Toolbar />
            <Canvas onValidationChange={handleValidation} />
          </>
        }
        right={<RightPanel isValid={isValid} errorMessage={errorMessage} />}
        bottom={<SlideCarousel />}
      />
      <ToastContainer />
    </>
  );
}
