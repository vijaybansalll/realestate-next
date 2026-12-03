import { ESTATE_STATS } from "@/data";
import type { StatItem } from "@/types";
import { SectionHeader } from "@/components/common";

interface StatsProps {
  stats?: StatItem[];
}

export function Stats({ stats = ESTATE_STATS }: StatsProps) {
  return (
    <section className="w-full border-y border-border/70 bg-card/70 px-5 py-14 sm:px-8 sm:py-20 lg:px-14">
      <SectionHeader
        align="center"
        title="Architectural Track Record"
        size="default"
        description="Residential work shaped across coastal, canyon, mountain, and city sites."
        descriptionSize="default"
      />

      <div className="mt-10 grid w-full grid-cols-1 divide-y divide-border/70 md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map((item) => (
          <div key={item.label} className="py-6 text-center md:px-8 md:py-2">
            <span className="font-heading text-4xl font-normal tracking-tight text-foreground sm:text-5xl">
              {item.value}
            </span>
            <p className="mt-3 text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Stats;
