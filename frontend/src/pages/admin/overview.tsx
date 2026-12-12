import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Pagination } from "../../components/ui/pagination";
import { Dashboard } from "../../features/analytics/dashboard";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { DateRange } from "../../types/domain";
import { useAdminDataMode } from "./layout";

const ranges: DateRange[] = [7, 30, 90];
export default function AdminOverview() {
  const [range, setRange] = useState<DateRange>(30);
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const sample = useAdminDataMode();
  const analytics = useQuery({
    queryKey: keys.analytics(range, sample),
    queryFn: () => services.analytics.summary(range, sample),
  });
  const activity = useQuery({
    queryKey: [...keys.activity(range, sample), page, type],
    queryFn: () =>
      services.pages.activity(
        range,
        { page, pageSize: 10, type: type || undefined },
        sample,
      ),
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
              onClick={() => {
                setRange(days);
                setPage(1);
              }}
            >
              Last {days} days
            </Button>
          ))}
        </div>
      </div>
      <div className="button-row">
        <Button
          variant="outline"
          disabled={analytics.isFetching || activity.isFetching}
          onClick={() => {
            void analytics.refetch();
            void activity.refetch();
          }}
        >
          Refresh dashboard
        </Button>
        <p>
          Asia/Kolkata ·{" "}
          {analytics.data
            ? "Updated " +
              new Date(
                analytics.data.generatedAt ?? analytics.dataUpdatedAt,
              ).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
              " IST"
            : "Waiting for report"}
        </p>
      </div>
      <label>
        Activity type{" "}
        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All activity</option>
          <option value="user_registered">Customer registrations</option>
          <option value="enquiry_submitted">Enquiries received</option>
          <option value="product_view">Product views</option>
          <option value="whatsapp_clicked">WhatsApp clicks</option>
        </select>
      </label>
      {analytics.isPending ? (
        <div className="dashboard-loading" aria-busy="true">
          <Loading label="Loading dashboard…" />
        </div>
      ) : analytics.isError ? (
        <ErrorState
          error={analytics.error}
          retry={() => void analytics.refetch()}
        />
      ) : (
        <Dashboard
          data={analytics.data}
          activity={activity.data?.items ?? []}
          activityState={
            activity.isPending ? (
              <Loading label="Loading activity…" />
            ) : activity.isError ? (
              <ErrorState
                error={activity.error}
                retry={() => void activity.refetch()}
              />
            ) : undefined
          }
        />
      )}
      {activity.data && !activity.isError && (
        <Pagination
          page={page}
          pageSize={10}
          total={activity.data.total}
          onPage={setPage}
        />
      )}
    </>
  );
}
