const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});
const numberFormatter = new Intl.NumberFormat("en-IN");
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
export const formatNumber = (value: number) => numberFormatter.format(value);
