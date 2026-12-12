import {
  Activity as ActivityIcon,
  ChartNoAxesCombined,
  ClipboardList,
  Eye,
  Package,
  Users,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate, formatNumber } from "../../lib/format";
import type { Activity, Analytics, Count } from "../../types/domain";

const chartColors = ["var(--forest)", "var(--sage)", "var(--earth)"];

function ChartPanel({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"dashboard-panel " + className}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function NoChart() {
  return (
    <p className="chart-empty">
      <ChartNoAxesCombined size={24} aria-hidden="true" /> No data for this
      period
    </p>
  );
}

function Breakdown({ entries }: { entries: Count[] }) {
  return (
    <ul className="dashboard-breakdown">
      {entries.map(({ name, value }) => (
        <li key={name}>
          <span>{name}</span>
          <strong>{formatNumber(value)}</strong>
        </li>
      ))}
    </ul>
  );
}

function CountChart({ entries }: { entries: Count[] }) {
  if (!entries.length) return <NoChart />;
  return (
    <>
      <div className="chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={entries} margin={{ left: 0, right: 12, top: 12 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="name" hide />
            <YAxis allowDecimals={false} width={36} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar
              dataKey="value"
              fill="var(--forest)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {entries.length > 10 ? (
        <details>
          <summary>View all figures</summary>
          <Breakdown entries={entries} />
        </details>
      ) : (
        <Breakdown entries={entries} />
      )}
    </>
  );
}

export function Dashboard({
  data,
  activity,
  activityState,
}: {
  data: Analytics;
  activity: Activity[];
  activityState?: ReactNode;
}) {
  const metrics = [
    {
      label: "Tracked sessions",
      value: formatNumber(data.visitors),
      Icon: UserRound,
      definition:
        "Distinct consented tab identifiers in this period, not verified unique people.",
    },
    {
      label: "Page views",
      value: formatNumber(data.pageViews),
      Icon: Eye,
      definition: "Validated page_view events after minute deduplication.",
    },
    {
      label: "Product views",
      value: formatNumber(data.productViews),
      Icon: Package,
      definition: "Validated product_view events after minute deduplication.",
    },
    {
      label: "Registered users",
      value: formatNumber(data.users),
      Icon: Users,
      definition:
        "Customer profiles created in this period; administrators excluded.",
    },
    {
      label: "Enquiries received",
      value: formatNumber(data.enquiries),
      Icon: ClipboardList,
      definition:
        "Persisted enquiries created in this period, including contact messages; not completed orders.",
    },
    {
      label: "Enquiry conversion rate",
      value:
        data.conversion === null
          ? "Unavailable"
          : data.conversion.toFixed(1) + "%",
      Icon: ActivityIcon,
      definition:
        "Distinct successfully submitting tracked sessions / tracked sessions × 100. Unavailable without sessions.",
    },
  ];
  return (
    <>
      <dl className="metrics">
        {metrics.map(({ label, value, Icon, definition }) => (
          <div key={label}>
            <dt title={definition}>
              <Icon size={16} aria-hidden="true" /> {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {!data.visitors && (
        <p className="notice" role="status">
          No tracked activity for this period. Enquiries and registrations
          remain available when optional analytics is disabled.
        </p>
      )}
      <details className="dashboard-panel">
        <summary>Metric definitions and coverage</summary>
        <p>
          Tracked sessions are consented tab identifiers, not verified unique
          people. Views count validated, deduplicated events. Registrations
          exclude administrators. Enquiries come from persisted records and
          include contact messages.
        </p>
        <p>
          Conversion is distinct sessions with a successful persisted enquiry
          divided by tracked sessions. It is unavailable without a denominator.
          The funnel requires ordered interactions within the same session and
          window; each stage percentage uses tracked sessions as its
          denominator.
        </p>
        <p>
          {data.availability?.limitations ??
            "Optional tracking can undercount activity. Today is partial."}
        </p>
        {data.availability && (
          <p>
            Tracking{" "}
            {data.availability.trackingEnabled ? "enabled" : "disabled"} on
            server · Retention {data.availability.retentionDays} days · Oldest
            retained event:{" "}
            {data.availability.oldestEvent
              ? new Date(data.availability.oldestEvent).toLocaleString(
                  "en-IN",
                  { timeZone: "Asia/Kolkata" },
                )
              : "None"}
          </p>
        )}
      </details>
      <div className="charts-grid">
        <ChartPanel title="Daily website traffic" className="wide-chart">
          {data.traffic.length ? (
            <>
              <p>
                Daily tracked sessions, page views and product views in
                Asia/Kolkata. Today is partial.
              </p>
              <ul className="chart-legend">
                <li>
                  <span aria-hidden="true" /> Tracked sessions
                </li>
                <li>
                  <span aria-hidden="true" /> Page views
                </li>
                <li>Product views</li>
              </ul>
              <div className="chart traffic-chart" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.traffic} margin={{ right: 20, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(date: string) => date.slice(5)}
                      minTickGap={24}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis width={34} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      name="Page views"
                      dataKey="pageViews"
                      stroke="var(--sage)"
                      fill="var(--sage)"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                    <Area
                      name="Tracked sessions"
                      dataKey="visitors"
                      stroke="var(--forest)"
                      fill="var(--forest)"
                      fillOpacity={0.2}
                      isAnimationActive={false}
                    />
                    <Area
                      name="Product views"
                      dataKey="productViews"
                      stroke="var(--earth)"
                      fill="var(--earth)"
                      fillOpacity={0.1}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <details className="chart-table">
                <summary>View daily traffic figures</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Sessions</th>
                      <th scope="col">Page views</th>
                      <th scope="col">Product views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.traffic.map((point) => (
                      <tr key={point.date}>
                        <td>{formatDate(point.date)}</td>
                        <td>{point.visitors}</td>
                        <td>{point.pageViews}</td>
                        <td>{point.productViews ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <NoChart />
          )}
        </ChartPanel>
        <ChartPanel title="Product popularity">
          {data.products.length ? (
            <CountChart entries={data.products} />
          ) : (
            <p className="chart-empty">No product views recorded</p>
          )}
        </ChartPanel>
        <ChartPanel title="Traffic sources">
          {data.sources.length ? (
            <>
              <div className="chart" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.sources}
                      nameKey="name"
                      dataKey="value"
                      innerRadius="45%"
                      outerRadius="75%"
                      isAnimationActive={false}
                    >
                      {data.sources.map((item, i) => (
                        <Cell
                          key={item.name}
                          fill={chartColors[i % chartColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="dashboard-breakdown">
                {data.sources.map((entry) => (
                  <li key={entry.name}>
                    <span>{entry.name}</span>
                    <strong>{formatNumber(entry.value)} sessions</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <NoChart />
          )}
        </ChartPanel>
        <ChartPanel title="Enquiry conversion funnel">
          <p>
            Sequential sessions; each stage must follow the previous stage in
            this window.
          </p>
          <CountChart entries={data.funnel} />
          <ul className="dashboard-breakdown">
            {data.funnel.map((entry) => (
              <li key={entry.name}>
                <span>{entry.name} · share of tracked sessions</span>
                <strong>
                  {data.visitors
                    ? ((100 * entry.value) / data.visitors).toFixed(1) + "%"
                    : "Unavailable"}
                </strong>
              </li>
            ))}
          </ul>
        </ChartPanel>
        <ChartPanel title="Enquiries by status">
          <CountChart entries={data.enquiryStatus ?? []} />
        </ChartPanel>
        <ChartPanel title="Enquiries by business type">
          <CountChart entries={data.enquiryBusinessTypes ?? []} />
        </ChartPanel>
        <ChartPanel title="Enquiries by product">
          <p>
            Multi-product enquiries count once in each product group. These are
            enquiries, not orders.
          </p>
          <CountChart entries={data.enquiryProducts ?? []} />
        </ChartPanel>
        <ChartPanel title="Enquiries over time">
          <CountChart
            entries={(data.enquiryTrend ?? []).map((point) => ({
              name: point.date,
              value: point.value,
            }))}
          />
        </ChartPanel>
        <ChartPanel title="Recent activity">
          {activityState ??
            (activity.length ? (
              <ul className="dashboard-breakdown activity-list">
                {activity.map((item) => (
                  <li key={item.id}>
                    <span>{item.label}</span>
                    <time dateTime={item.createdAt}>
                      {new Date(item.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      IST
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="chart-empty">No recent activity</p>
            ))}
        </ChartPanel>
      </div>
    </>
  );
}
