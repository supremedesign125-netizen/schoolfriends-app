import { SENEGAL_SCHOOLS } from '../config/senegal';
import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import { ProposedSchool, School, SenegalRegionId } from '../types';
import { ISchoolDirectoryService, ServiceResult } from './contracts';

interface SchoolProposalRow {
  id: string;
  school_name: string;
  region: string;
  city: string;
  school_type: 'Collège' | 'Lycée' | 'Collège & Lycée';
  status: 'pending' | 'approved' | 'rejected';
}

export const supabaseSchoolService: ISchoolDirectoryService = {
  async listSchoolsByRegion(regionId?: SenegalRegionId): Promise<School[]> {
    const baseSchools = regionId
      ? SENEGAL_SCHOOLS.filter((s) => s.regionId === regionId)
      : SENEGAL_SCHOOLS;

    if (!supabase) {
      return baseSchools;
    }

    try {
      let query = supabase
        .from('school_proposals')
        .select('id, school_name, region, city, school_type, status')
        .eq('status', 'approved');

      if (regionId) {
        query = query.eq('region', regionId);
      }

      const { data, error } = await query;
      if (error || !data) return baseSchools;

      const approvedFromDb: School[] = (data as SchoolProposalRow[]).map((row) => ({
        id: row.id,
        name: row.school_name,
        type: row.school_type,
        regionId: row.region as SenegalRegionId,
        city: row.city,
        isOfficialCatalog: false,
      }));

      const seenNames = new Set(baseSchools.map((s) => s.name.toLowerCase()));
      const merged = [...baseSchools];
      for (const item of approvedFromDb) {
        if (!seenNames.has(item.name.toLowerCase())) {
          merged.push(item);
        }
      }
      return merged;
    } catch {
      return baseSchools;
    }
  },

  async proposeMissingSchool(proposal: ProposedSchool): Promise<ServiceResult<School>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        return {
          ok: false,
          errorMessage: 'Connecte-toi pour enregistrer la proposition d’établissement en base.',
        };
      }

      const { data, error } = await supabase
        .from('school_proposals')
        .insert({
          proposed_by: userId,
          school_name: proposal.name.trim(),
          region: proposal.regionId,
          city: proposal.city.trim(),
          school_type: proposal.type,
          status: 'pending',
        })
        .select('id, school_name, region, city, school_type, status')
        .single();

      if (error) {
        return { ok: false, errorMessage: error.message };
      }

      const row = data as SchoolProposalRow;
      return {
        ok: true,
        data: {
          id: row.id,
          name: row.school_name,
          type: row.school_type,
          regionId: row.region as SenegalRegionId,
          city: row.city,
          isOfficialCatalog: false,
        },
      };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible d’enregistrer la proposition d’établissement.',
      };
    }
  },
};
