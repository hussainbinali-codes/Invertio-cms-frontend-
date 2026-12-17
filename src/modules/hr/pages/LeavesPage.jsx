import React, { useEffect, useState } from "react";
import axios from "../../../api/axios";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../../components/ui/Card";
import Table, {
  TableHeader,
  TableRow,
  TableHead,
  TableCell,
} from "../../../components/ui/Table";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import Input from "../../../components/ui/Input";
import {
  Calendar,
  Clock,
  Send,
  Loader2,
  AlertCircle,
  History,
  Info,
} from "lucide-react";
import toast from "react-hot-toast";
import StatCard from "../../../components/ui/StatCard";
import { cn } from "../../../utils/cn";
import Skeleton from "../../../components/ui/Skeleton";
import { hasPermission } from "../../../utils/permissionUtils";

// Normal dimension KPI Card component
const KpiCard = ({ title, value, icon: Icon, subtext, trend }) => {
  return (
    <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm hover:border-slate-300 transition-all flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          {title}
        </span>
        {Icon && (
          <div className="p-1.5 bg-slate-50 border border-slate-100 rounded-lg">
            <Icon className="w-3.5 h-3.5 text-slate-500" />
          </div>
        )}
      </div>

      <div className="mt-1.5">
        <span className="text-2xl font-bold text-slate-800 tracking-tight">
          {value}
        </span>
      </div>

      {(trend || subtext) && (
        <div className="mt-1.5 flex items-center gap-1.5">
          {trend && (
            <span className={cn(
              "text-[10px] font-bold px-1.5 py-0.5 rounded",
              trend.startsWith('+') ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"
            )}>
              {trend}
            </span>
          )}
          {subtext && (
            <span className="text-xs text-slate-500 font-medium font-mono">
              {subtext}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

// Premium Double-Bezel Card Container component
const PremiumCard = ({ title, subtitle, icon: Icon, children, className, headerRight }) => {
  return (
    <div className={cn("bg-slate-200/30 p-1.5 rounded-2xl border border-slate-200/10 flex flex-col", className)}>
      <div className="bg-white rounded-[calc(1rem-0.125rem)] border border-slate-200/20 shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_4px_16px_-8px_rgba(0,0,0,0.02)] overflow-hidden h-full flex flex-col flex-1">
        {(title || subtitle) && (
          <div className="px-4 py-2.5 sm:py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              {Icon && (
                <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-100">
                  <Icon className="w-4 h-4 text-slate-500" />
                </div>
              )}
              <div>
                {title && <h3 className="text-sm font-semibold text-slate-900 tracking-tight">{title}</h3>}
                {subtitle && <p className="text-xs text-slate-500 font-medium mt-0.5">{subtitle}</p>}
              </div>
            </div>
            {headerRight}
          </div>
        )}
        <div className="flex-1 flex flex-col">
          {children}
        </div>
      </div>
    </div>
  );
};

const LeavesPage = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectionType, setSelectionType] = useState("single");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [leaveType, setLeaveType] = useState("Available");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("apply");

  const paidUsedInMonth = React.useMemo(() => {
    const refDate = startDate ? new Date(startDate) : new Date();
    if (isNaN(refDate.getTime())) return 0;
    const targetYear = refDate.getFullYear();
    const targetMonth = refDate.getMonth();

    return leaves.reduce((sum, l) => {
      if (!l || l.leave_type === "Unpaid") return sum;
      if (!["Approved", "Pending"].includes(l.status)) return sum;
      const d = new Date(l.start_date);
      if (isNaN(d.getTime())) return sum;
      if (d.getFullYear() === targetYear && d.getMonth() === targetMonth) {
        return sum + (parseFloat(l.days_count) || 0);
      }
      return sum;
    }, 0);
  }, [leaves, startDate]);

  const isPaidExhausted = paidUsedInMonth >= 1;

  useEffect(() => {
    if (isPaidExhausted) {
      setLeaveType("Unpaid");
    }
  }, [isPaidExhausted]);

  const requestedRangeDays = React.useMemo(() => {
    if (selectionType !== "range" || !startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 1;
    return Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1;
  }, [selectionType, startDate, endDate]);

  const fetchLeaves = async () => {
    try {
      // First try fetching the user's personal leaves
      const res = await axios.get("/hr/leaves/my");
      const myLeaves = res.data.data || [];
      if (myLeaves.length > 0) {
        setLeaves(myLeaves);
      } else if (hasPermission("hr")) {
        // If no personal leaves, check if company leaves are available (only for Admin/HR)
        try {
          const fallbackRes = await axios.get("/hr/leaves");
          setLeaves(fallbackRes.data.data && fallbackRes.data.data.length > 0 ? fallbackRes.data.data : myLeaves);
        } catch {
          setLeaves(myLeaves);
        }
      } else {
        // Standard user with no leaves applied yet
        setLeaves([]);
      }
    } catch (err) {
      console.warn("Could not fetch personal leaves:", err);
      // Only fall back to company leaves if user actually has HR permissions
      if (hasPermission("hr")) {
        try {
          const fallbackRes = await axios.get("/hr/leaves");
          setLeaves(fallbackRes.data.data || []);
        } catch (fallbackErr) {
          console.error("Failed to load leaves:", fallbackErr);
          toast.error("Failed to load leaves");
        }
      } else {
        setLeaves([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const start_date = formData.get("start_date");
    let end_date = formData.get("end_date");
    const reason = formData.get("reason");
    const leave_type = formData.get("leave_type");

    if (selectionType === "single") {
      end_date = start_date;
    }

    if (new Date(end_date) < new Date(start_date)) {
      toast.error("End date cannot be earlier than start date");
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post("/hr/leaves", {
        start_date,
        end_date,
        reason,
        leave_type,
      });
      toast.success("Leave requested successfully");
      fetchLeaves();
      e.target.reset();
      setStartDate("");
      setEndDate("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full min-w-0 flex-1 flex flex-col gap-3 pb-4 animate-in fade-in duration-200">
        {/* Header section skeleton */}
        <div className="flex flex-col justify-between items-start gap-1 shrink-0">
          <Skeleton className="h-6 w-44 rounded-lg" />
          <Skeleton className="h-3.5 w-72 rounded-md" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full min-w-0 items-start">
          {/* Left Column: Apply for Leave & Allowance Note Skeleton */}
          <div className="lg:col-span-1 flex flex-col gap-3 w-full min-w-0">
            {/* Form Card Skeleton */}
            <div className="bg-slate-200/30 p-1.5 rounded-2xl border border-slate-200/10">
              <div className="bg-white rounded-[calc(1rem-0.125rem)] border border-slate-200/20 p-4 space-y-3.5">
                {/* Header */}
                <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                  <Skeleton className="w-7 h-7 rounded-lg" />
                  <div className="space-y-1">
                    <Skeleton className="w-28 h-4 rounded-md" />
                    <Skeleton className="w-40 h-3 rounded-md" />
                  </div>
                </div>

                {/* Segmented Toggle capsule skeleton */}
                <div className="bg-slate-100/80 p-1 rounded-xl flex gap-1">
                  <Skeleton className="h-7 flex-1 rounded-lg" />
                  <Skeleton className="h-7 flex-1 rounded-lg" />
                </div>

                {/* Date Input skeleton */}
                <div className="space-y-1">
                  <Skeleton className="w-20 h-3 rounded-md" />
                  <Skeleton className="h-8.5 w-full rounded-xl" />
                </div>

                {/* Leave Type selector skeleton */}
                <div className="space-y-1">
                  <Skeleton className="w-20 h-3 rounded-md" />
                  <Skeleton className="h-8.5 w-full rounded-xl" />
                </div>

                {/* Reason Textarea skeleton */}
                <div className="space-y-1">
                  <Skeleton className="w-16 h-3 rounded-md" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>

                {/* Submit button skeleton */}
                <Skeleton className="h-9 w-full rounded-xl" />
              </div>
            </div>

            {/* Monthly Allowance Note Skeleton */}
            <div className="bg-blue-50/60 border border-blue-200/60 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skeleton className="w-4 h-4 rounded-full" />
                  <Skeleton className="w-32 h-3.5 rounded-md" />
                </div>
                <Skeleton className="w-20 h-4 rounded-md" />
              </div>
              <Skeleton className="w-full h-3 rounded-md" />
              <Skeleton className="w-4/5 h-2.5 rounded-md" />
            </div>
          </div>

          {/* Right Column: Leave History Table Skeleton */}
          <div className="lg:col-span-2 w-full min-w-0 flex flex-col">
            <div className="bg-slate-200/30 p-1.5 rounded-2xl border border-slate-200/10">
              <div className="bg-white rounded-[calc(1rem-0.125rem)] border border-slate-200/20 overflow-hidden">
                {/* Table Header Row Skeleton */}
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-7 h-7 rounded-lg" />
                    <div className="space-y-1">
                      <Skeleton className="w-24 h-4 rounded-md" />
                      <Skeleton className="w-48 h-3 rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="w-16 h-5 rounded-md" />
                </div>

                {/* Column Titles Skeleton */}
                <div className="bg-slate-50/80 px-4 py-2 border-b border-slate-200/60 grid grid-cols-12 gap-2">
                  <Skeleton className="col-span-3 h-3 rounded-md" />
                  <Skeleton className="col-span-2 h-3 rounded-md" />
                  <Skeleton className="col-span-5 h-3 rounded-md" />
                  <Skeleton className="col-span-2 h-3 rounded-md ml-auto w-12" />
                </div>

                {/* Row Skeletons */}
                <div className="p-2 space-y-1">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="px-3 py-3 rounded-xl border border-slate-100 grid grid-cols-12 items-center gap-2"
                    >
                      <div className="col-span-3 space-y-1">
                        <Skeleton className="h-3.5 w-24 rounded-md" />
                        <Skeleton className="h-2.5 w-12 rounded-md" />
                      </div>
                      <div className="col-span-2">
                        <Skeleton className="h-5 w-16 rounded-md" />
                      </div>
                      <div className="col-span-5">
                        <Skeleton
                          className={cn(
                            "h-3 rounded-md",
                            i % 2 === 0 ? "w-4/5" : "w-3/5"
                          )}
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 flex-1 flex flex-col gap-3 pb-4">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-950 tracking-tight">
            Time Off & Holidays
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-normal">
            Manage your annual leave balance and request time off.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("apply")}
            className={cn(
              "px-4 py-2 text-xs font-semibold rounded-xl border transition-all flex items-center gap-2 cursor-pointer",
              activeTab === "apply"
                ? "bg-primary-600 text-white border-primary-600"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Apply for Leave</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={cn(
              "px-4 py-2 text-xs font-semibold rounded-xl border transition-all flex items-center gap-2 cursor-pointer",
              activeTab === "history"
                ? "bg-primary-600 text-white border-primary-600"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <History className="w-3.5 h-3.5" />
            <span>Leave History</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono",
                activeTab === "history"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {leaves.length}
            </span>
          </button>
        </div>
      </div>

      {activeTab === "apply" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full min-w-0 items-start">
          {/* Apply for Leave Card */}
          <div className="lg:col-span-7 w-full min-w-0">
            {/* Apply for Leave Card */}
            <PremiumCard title="Apply for Leave" subtitle="Submit request for authorization" icon={Calendar}>
              <div className="p-3.5 sm:p-4">
                <form onSubmit={handleApply} className="space-y-3">
                  {/* Selection toggle capsule */}
                  <div className="bg-slate-100 border border-slate-200/50 rounded-xl p-1 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectionType("single");
                      }}
                      className={cn(
                        "flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 active:scale-[0.98]",
                        selectionType === "single"
                          ? "bg-white text-blue-600 shadow-sm border border-slate-200/20 font-semibold"
                          : "text-slate-500 hover:text-slate-700",
                      )}
                    >
                      Single Day
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectionType("range");
                      }}
                      className={cn(
                        "flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 active:scale-[0.98]",
                        selectionType === "range"
                          ? "bg-white text-blue-600 shadow-sm border border-slate-200/20 font-semibold"
                          : "text-slate-500 hover:text-slate-700",
                      )}
                    >
                      Date Range
                    </button>
                  </div>

                  <Input
                    label={selectionType === "single" ? "Select Date" : "Start Date"}
                    name="start_date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rounded-xl border-slate-200 text-xs py-1.5 h-8.5"
                  />

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Leave Type
                    </label>
                    <select
                      name="leave_type"
                      value={isPaidExhausted ? "Unpaid" : leaveType}
                      onChange={(e) => setLeaveType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      required
                    >
                      <option value="Available" disabled={isPaidExhausted}>
                        {isPaidExhausted ? "Paid Leave (Already used this month)" : "Paid Leave"}
                      </option>
                      <option value="Unpaid">Unpaid Leave</option>
                    </select>
                    {isPaidExhausted && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5 font-medium">
                        Your 1 monthly Paid Leave is already used/pending for this month. This request will be submitted as Unpaid Leave.
                      </p>
                    )}
                  </div>

                  {selectionType === "range" ? (
                    <div className="space-y-1.5">
                      <Input
                        label="End Date"
                        name="end_date"
                        type="date"
                        required
                        min={startDate}
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="rounded-xl border-slate-200 text-xs py-1.5 h-8.5"
                      />
                      {!isPaidExhausted && leaveType !== "Unpaid" && requestedRangeDays > 1 && (
                        <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200/80 rounded-lg px-2.5 py-1.5 font-medium">
                          1 day will be submitted as Paid Leave, and the remaining {requestedRangeDays - 1} {requestedRangeDays - 1 === 1 ? "day" : "days"} will be Unpaid Leave.
                        </p>
                      )}
                    </div>
                  ) : null}

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Reason
                    </label>
                    <textarea
                      name="reason"
                      rows={2}
                      className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
                      placeholder="Briefly explain your absence..."
                      required
                    />
                  </div>

                  <div className="bg-slate-200/30 p-0.5 rounded-xl border border-slate-200/20 active:scale-[0.98] transition-all duration-300">
                    <Button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2 text-xs font-semibold shadow-sm flex items-center justify-center gap-2"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Submit Request
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </PremiumCard>
          </div>

          {/* Monthly Allowance Note */}
          <div className="lg:col-span-5 bg-blue-50/80 border border-blue-200/90 rounded-2xl p-4 space-y-2 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800 tracking-tight">Monthly Allowance Note</span>
              </div>
              <span className="text-[11px] font-bold text-blue-700 bg-blue-100/90 px-2 py-0.5 rounded-md font-mono border border-blue-200">
                1 Day / Month
              </span>
            </div>
            <div className="text-xs text-slate-600 leading-relaxed font-normal">
              <span className="font-semibold text-slate-700">Paid Leave / Sick Leave:</span> 1 day allowance allocated each month (resets on the 1st).
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed font-normal italic border-t border-blue-100/90 pt-1.5">
              * Allowances do not carry forward. Any additional requests within the same month will be marked as Unpaid Leave.
            </p>
          </div>
        </div>
      ) : (
        /* Leave History Tab */
        <div className="w-full min-w-0 flex flex-col">
          <PremiumCard
            title="Leave History"
            subtitle="Historical timeline of requests & approvals"
            icon={History}
            className="w-full flex flex-col"
            headerRight={
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-mono border border-slate-200/60">
                {leaves.length} {leaves.length === 1 ? 'Record' : 'Records'}
              </span>
            }
          >
            <div className="h-[calc(100vh-13rem)] min-h-[360px] overflow-y-auto overflow-x-auto custom-scrollbar">
              {leaves.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Clock className="w-9 h-9 mx-auto mb-3 opacity-20" />
                  <p className="font-medium text-sm text-slate-600">No leave history found.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10 border-b border-slate-200">
                    <TableRow>
                      <TableHead className="py-3 px-5 text-xs font-semibold text-slate-500 text-left w-[24%] min-w-[160px]">Dates</TableHead>
                      <TableHead className="py-3 px-5 text-xs font-semibold text-slate-500 text-left w-[18%] min-w-[120px]">Type</TableHead>
                      <TableHead className="py-3 px-5 text-xs font-semibold text-slate-500 text-left w-[44%] min-w-[220px]">Reason</TableHead>
                      <TableHead className="py-3 px-5 text-xs font-semibold text-slate-500 text-right w-[14%] min-w-[100px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <tbody>
                    {leaves.map((leave) => (
                      <TableRow key={leave.id} className="hover:bg-slate-50/60 transition-colors">
                        <TableCell className="py-3.5 px-5 align-middle text-left">
                          <div className="text-sm font-bold text-slate-800">
                            {new Date(leave.start_date).toLocaleDateString(
                              "en-IN",
                              { timeZone: "Asia/Kolkata" },
                            )}
                            {leave.start_date !== leave.end_date &&
                              ` - ${new Date(leave.end_date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`}
                          </div>
                          <div className="text-xs text-slate-500 font-medium mt-0.5">
                            {leave.days_count}{" "}
                            {parseFloat(leave.days_count) === 1
                              ? "day"
                              : "days"}
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 px-5 align-middle text-left">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={
                                leave.leave_type === "Available"
                                  ? "outline"
                                  : leave.leave_type === "Sick Leave"
                                    ? "success"
                                    : leave.leave_type === "Unpaid"
                                      ? "danger"
                                      : "secondary"
                              }
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-md"
                            >
                              {leave.leave_type === "Available" || !leave.leave_type
                                ? "Paid Leave"
                                : leave.leave_type === "Unpaid"
                                  ? "Unpaid Leave"
                                  : leave.leave_type}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 px-5 align-middle text-left">
                          <p className="text-sm text-slate-700 max-w-xl truncate" title={leave.reason}>
                            {leave.reason}
                          </p>
                        </TableCell>
                        <TableCell className="py-3.5 px-5 align-middle text-right">
                          <Badge
                            variant={
                              leave.status === "Approved"
                                ? "success"
                                : leave.status === "Rejected"
                                  ? "danger"
                                  : "primary"
                            }
                            className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          >
                            {leave.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>
          </PremiumCard>
        </div>
      )}
    </div>
  );
};

export default LeavesPage;
