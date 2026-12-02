import { useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import RecordDetailDialog from "@/components/common/RecordDetailDialog";

export default function ViewRecordButton({ title, description, rows }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => setOpen(true)}
        aria-label="Ver"
        title="Ver"
      >
        <Eye className="h-3.5 w-3.5" />
      </Button>
      <RecordDetailDialog open={open} onOpenChange={setOpen} title={title} description={description} rows={rows} />
    </>
  );
}