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
      <Breakdown entries={entries} />
    </>
  );
}

export function Dashboard({
  data,
  activity,
}: {
  data: Analytics;
  activity: Activity[];
}) {
  const metrics = [
    {
      label: "Unique tracked visitors",
      value: formatNumber(data.visitors),
      Icon: UserRound,
    },
    { label: "Page views", value: formatNumber(data.pageViews), Icon: Eye },
    {
      label: "Product views",
      value: formatNumber(data.productViews),
      Icon: Package,
    },
    { label: "Registered users", value: formatNumber(data.users), Icon: Users },
    {
      label: "B2B enquiries",
      value: formatNumber(data.enquiries),
      Icon: ClipboardList,
    },
    {
      label: "Enquiry conversion rate",
      value: data.conversion.toFixed(data.conversion ? 1 : 0) + "%",
      Icon: ActivityIcon,
    },
  ];
  return (
    <>
      <dl className="metrics">
        {metrics.map(({ label, value, Icon }) => (
          <div key={label}>
            <dt>
              <Icon size={16} aria-hidden="true" /> {label}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {!data.visitors && (
        <p className="notice" role="status">
          No analytics data for this period. Turn on sample data to explore the
          charts.
        </p>
      )}
      <div className="charts-grid">
        <ChartPanel title="Daily website traffic" className="wide-chart">
          {data.traffic.length ? (
            <>
              <p>Unique visitors and page views over the selected period.</p>
              <ul className="chart-legend">
                <li>
                  <span aria-hidden="true" /> Visitors
                </li>
                <li>
                  <span aria-hidden="true" /> Page views
                </li>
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
                      name="Visitors"
                      dataKey="visitors"
                      stroke="var(--forest)"
                      fill="var(--forest)"
                      fillOpacity={0.2}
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
                      <th scope="col">Visitors</th>
                      <th scope="col">Page views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.traffic.map((point) => (
                      <tr key={point.date}>
                        <td>{formatDate(point.date)}</td>
                        <td>{point.visitors}</td>
                        <td>{point.pageViews}</td>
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
          <CountChart entries={data.products} />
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
                    <Tooltip formatter={(value) => value + "%"} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="dashboard-breakdown">
                {data.sources.map((entry) => (
                  <li key={entry.name}>
                    <span>{entry.name}</span>
                    <strong>{entry.value}%</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <NoChart />
          )}
        </ChartPanel>
        <ChartPanel title="Enquiry conversion funnel">
          <CountChart entries={data.funnel} />
        </ChartPanel>
        <ChartPanel title="Recent activity">
          {activity.length ? (
            <ul className="dashboard-breakdown activity-list">
              {activity.map((item) => (
                <li key={item.id}>
                  <span>{item.label}</span>
                  <time dateTime={item.createdAt}>
                    {formatDate(item.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="chart-empty">No recent activity</p>
          )}
        </ChartPanel>
      </div>
    </>
  );
}
