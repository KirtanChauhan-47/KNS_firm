import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Dashboard } from "../../features/analytics/dashboard";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { DateRange } from "../../types/domain";
import { useAdminDataMode } from "./layout";

const ranges: DateRange[] = [7, 30, 90];
export default function AdminOverview() {
  const [range, setRange] = useState<DateRange>(30);
  const sample = useAdminDataMode();
  const analytics = useQuery({
    queryKey: keys.analytics(range, sample),
    queryFn: () => services.analytics.summary(range, sample),
  });
  const activity = useQuery({
    queryKey: keys.activity(range, sample),
    queryFn: () => services.activity.recent(range, sample),
  });
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Overview</h1>
          <p>Website activity and wholesale enquiry performance.</p>
        </div>
        <div className="range-picker" role="group" aria-label="Date range">
          {ranges.map((days) => (
            <Button
              key={days}
              variant={range === days ? "primary" : "outline"}
              aria-pressed={range === days}
              onClick={() => setRange(days)}
            >
              Last {days} days
            </Button>
          ))}
        </div>
      </div>
      {analytics.isPending || activity.isPending ? (
        <Loading label="Loading dashboard…" />
      ) : analytics.isError || activity.isError ? (
        <ErrorState
          error={analytics.error ?? activity.error}
          retry={() => {
            void analytics.refetch();
            void activity.refetch();
          }}
        />
      ) : (
        <Dashboard data={analytics.data} activity={activity.data} />
      )}
    </>
  );
}
