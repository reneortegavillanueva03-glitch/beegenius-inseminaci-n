import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";

const pad = (value) => String(value).padStart(2, "0");

export default function Co2Timer() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const minutes = Math.floor(seconds / 60);
  const ideal = minutes >= 3 && minutes <= 5;

  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2">
        <Timer className="h-4 w-4 text-honey" />
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Cronómetro de narcosis</h2>
      </div>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">Narcosis objetivo con CO₂: 3 a 5 minutos</p>

      <p
        className={`num mt-3 font-heading text-[38px] font-extrabold leading-none tracking-tight ${
          ideal ? "text-success" : "text-foreground"
        }`}
      >
        {pad(minutes)}:{pad(seconds % 60)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant={running ? "secondary" : "default"} onClick={() => setRunning((value) => !value)}>
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {running ? "Pausar" : seconds ? "Continuar" : "Iniciar"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setRunning(false);
            setSeconds(0);
          }}
          disabled={!seconds && !running}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar
        </Button>
      </div>
    </div>
  );
}