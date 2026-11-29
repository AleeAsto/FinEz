import { ModulePlaceholder } from "@/components/ui/module-placeholder";

export function ModulePage({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl leading-8 font-bold tracking-[-0.6px] sm:text-[28px] sm:leading-9 sm:tracking-[-0.7px]">{title}</h1>
      <ModulePlaceholder />
    </div>
  );
}
