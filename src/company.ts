// 金額は万円。week は決算済みの週数。
export const weeksPerYear = 52;
export const finalWeek = 3 * weeksPerYear;
export const salesGoal = 10000;
export const fixedCost = 30;
export const weeklySalary = 10;

export interface Company {
  week: number;
  cash: number;
  annualSales: number;
  employees: number;
}

export const founding: Readonly<Company> = {
  week: 0,
  cash: 300,
  annualSales: 0,
  employees: 0,
};

// 現在の決算に使う人員。創業者の報酬は固定費に含む。
export function team(company: Company) {
  return {
    capacity: 1 + company.employees,
    payroll: weeklySalary * company.employees,
  };
}

export function outcome(company: Company) {
  if (company.cash < 0) return "倒産";
  if (company.week < finalWeek) return null;
  return company.annualSales >= salesGoal ? "目標達成" : "目標未達";
}

export interface WeekPlan {
  revenue: number;
  cost: number;
  requiredCapacity: number;
  hire: boolean;
}

export function closeWeek(company: Company, plan: WeekPlan): Company {
  if (outcome(company)) throw new Error("経営は終了しました");
  const { capacity, payroll } = team(company);
  if (
    !Number.isSafeInteger(plan.requiredCapacity) ||
    plan.requiredCapacity < 1 ||
    plan.requiredCapacity > capacity
  )
    throw new Error("必要な開発力を確認してください");
  if (
    ![plan.revenue, plan.cost].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    throw new Error("金額は0以上の整数で指定してください");

  const previousSales =
    company.week % weeksPerYear === 0 ? 0 : company.annualSales;
  return {
    week: company.week + 1,
    cash: company.cash + plan.revenue - plan.cost - fixedCost - payroll,
    annualSales: previousSales + plan.revenue,
    employees: company.employees + (plan.hire ? 1 : 0),
  };
}
