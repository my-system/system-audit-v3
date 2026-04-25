"use client";
import { useMemo } from "react";
import { useDashboardStore } from "@/lib/store";
import {
  filterTransactions,
  filterAlerts,
  calculateKPIs,
  generateDailyTrendData,
  generateHourlyTrendData,
  generateLocationData,
  generateRiskDistributionData,
  generateGraphData,
  generateCircularFlows,
  generateActivityFeed,
  generateUserProfile,
  generateTimelineEvents,
} from "@/lib/calculations";
import type {
  Transaction,
  AlertCenterAlert,
  InvestigationCase,
  GlobalFilters,
} from "@/types";

export function useDashboardData() {
  const { transactions, alerts, cases, filters } = useDashboardStore();

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, filters),
    [transactions, filters]
  );

  const filteredAlerts = useMemo(
    () => filterAlerts(alerts, filters),
    [alerts, filters]
  );

  const kpis = useMemo(
    () => calculateKPIs(filteredTransactions, filteredAlerts),
    [filteredTransactions, filteredAlerts]
  );

  const dailyTrend = useMemo(
    () => generateDailyTrendData(filteredTransactions),
    [filteredTransactions]
  );

  const hourlyTrend = useMemo(
    () => generateHourlyTrendData(filteredTransactions),
    [filteredTransactions]
  );

  const locationData = useMemo(
    () => generateLocationData(filteredTransactions),
    [filteredTransactions]
  );

  const riskDistribution = useMemo(
    () => generateRiskDistributionData(filteredAlerts),
    [filteredAlerts]
  );

  const graphData = useMemo(
    () => generateGraphData(filteredTransactions),
    [filteredTransactions]
  );

  const circularFlows = useMemo(
    () => generateCircularFlows(filteredTransactions),
    [filteredTransactions]
  );

  const activityFeed = useMemo(
    () => generateActivityFeed(filteredTransactions, filteredAlerts, cases),
    [filteredTransactions, filteredAlerts, cases]
  );

  const getUserProfile = (userId: string) => {
    return useMemo(
      () => generateUserProfile(userId, transactions),
      [userId, transactions]
    );
  };

  const getTimelineEvents = (caseId: string, notes: any[]) => {
    return useMemo(
      () => generateTimelineEvents(caseId, filteredTransactions, filteredAlerts, notes),
      [caseId, filteredTransactions, filteredAlerts, notes]
    );
  };

  return {
    transactions,
    alerts,
    cases,
    filters,
    filteredTransactions,
    filteredAlerts,
    kpis,
    dailyTrend,
    hourlyTrend,
    locationData,
    riskDistribution,
    graphData,
    circularFlows,
    activityFeed,
    getUserProfile,
    getTimelineEvents,
  };
}
