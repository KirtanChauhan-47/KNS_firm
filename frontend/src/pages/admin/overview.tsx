import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Dashboard } from "../../features/analytics/dashboard";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { DateRange } from "../../types/domain";
import { useAdminDataMode } from "./layout";

import { config } from "../../config/site";

const ranges: DateRange[] = [7, 30, 90];
export default function AdminOverview() {
  const [range, setRange] = useState<DateRange>(30);
  const sample = useAdminDataMode();
  const analytics = useQuery({
    enabled: config.preview,
    queryKey: keys.analytics(range, sample),
    queryFn: () => services.analytics.summary(range, sample),
  });
  const activity = useQuery({
    enabled: config.preview,
    queryKey: keys.activity(range, sample),
    queryFn: () => services.activity.recent(range, sample),
  });
  if (!config.preview)
    return (
      <>
        <div className="admin-title">
          <h1>Overview</h1>
        </div>
        <div className="dashboard-panel">
          <h2>Analytics not yet available</h2>
          <p>
            Analytics aggregation and activity reporting are planned for Sprint
            3. Use Users, Enquiries and Products to manage current records.
          </p>
        </div>
      </>
    );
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
