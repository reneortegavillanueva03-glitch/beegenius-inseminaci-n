import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function RecordDetailDialog({ open, onOpenChange, title, description, rows = [] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-[17px] font-bold">{title}</DialogTitle>
          {description && <DialogDescription className="text-[12.5px]">{description}</DialogDescription>}
        </DialogHeader>
        <dl className="divide-y overflow-hidden rounded-xl border">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
              <dt className="text-[11.5px] text-muted-foreground">{row.label}</dt>
              <dd className="num max-w-[62%] whitespace-pre-line text-right text-[12px] font-semibold text-foreground/85">
                {row.value === undefined || row.value === null || row.value === "" ? "—" : row.value}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}