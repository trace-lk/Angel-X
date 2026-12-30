import { MemberHome } from "@/components/MemberHome";
import { getMyCohorts } from "@/api/cohorts";
import { useFetch } from "@/hooks/useFetch";
import { StartupPitches } from "./StartupPitches";

export const StartupDashboard = () => {
  const { data } = useFetch(getMyCohorts);
  return (
    <MemberHome startup cohort={data?.data?.[0]}>
      <StartupPitches />
    </MemberHome>
  );
};
