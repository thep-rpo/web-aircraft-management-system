export type UserRole =
  | 'PROCUREMENT_OFFICER'
  | 'FLEET_ENGINEER'
  | 'SQUADRON_COMMANDER';

export interface BudgetSummaryDTO {
  fiscalYear: number;
  initialAmount: number;
  spentAmount: number;
  remainingAmount: number;
}

export interface FleetStatusSummaryDTO {
  totalAircraft: number;
  flightReady: number;
  onMission: number;
  maintenance: number;
}

export interface DashboardSummaryDTO {
  budget: BudgetSummaryDTO | null;
  fleet: FleetStatusSummaryDTO;
  activeContractsCount: number;
  scheduledMissionsCount: number;
  maintenanceAlertsCount: number;
}