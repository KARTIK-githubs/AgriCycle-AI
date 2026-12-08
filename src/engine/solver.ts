import { AssessmentInput, FarmerPriority } from '../types';
import { SEED_PATHWAYS, PathwayDefinition } from '../data/seedPathways';
import { SEED_RESOURCES, ResourceEntity, DISTRICT_CENTROIDS, calculateDistanceKm } from '../data/seedResources';

export interface ScoredPathway {
  pathway: PathwayDefinition;
  feasible: boolean;
  exclusionReason?: string;
  exclusionReasonHi?: string;
  suitabilityScore: number; // 0 to 100
  estimatedCostTotalINR: number;
  estimatedCostPerAcreINR: number;
  nearestResource?: ResourceEntity;
  distanceKm: number | null;
  turnaroundDays: number;
  scoringFactors: {
    timeScore: number;
    machineryScore: number;
    distanceScore: number;
    costScore: number;
    priorityScore: number;
    cropScore: number;
  };
  keyRationale: string[];
  keyRationaleHi: string[];
  isRecommended: boolean;
}

export interface DecisionResult {
  assessment: AssessmentInput;
  timestamp: string;
  primaryRecommendation: ScoredPathway | null;
  alternativeOptions: ScoredPathway[];
  excludedPathways: ScoredPathway[];
  explanation: {
    summary: string;
    summaryHi: string;
    whyThisOption: string[];
    whyThisOptionHi: string[];
    importantConstraints: string[];
    importantConstraintsHi: string[];
    dataAssumptions: string[];
    dataAssumptionsHi: string[];
  };
}

/**
 * Find the nearest relevant resource entity supporting a pathway from farmer's location
 */
export function findNearestResourceForPathway(
  district: string,
  pathwayId: string
): { resource: ResourceEntity; distanceKm: number } | null {
  const farmCoord = DISTRICT_CENTROIDS[district];
  if (!farmCoord) return null;

  // Filter resources that support this pathway
  const matching = SEED_RESOURCES.filter(r => r.supportedPathways.includes(pathwayId));
  if (matching.length === 0) return null;

  let bestResource = matching[0];
  let minDistance = calculateDistanceKm(farmCoord, bestResource.coordinates);

  for (let i = 1; i < matching.length; i++) {
    const dist = calculateDistanceKm(farmCoord, matching[i].coordinates);
    if (dist < minDistance) {
      minDistance = dist;
      bestResource = matching[i];
    }
  }

  return { resource: bestResource, distanceKm: minDistance };
}

/**
 * Determine dynamic scoring weights based on farmer stated priority
 */
function getPriorityWeights(priority: FarmerPriority) {
  switch (priority) {
    case 'lowest_cost':
      return { time: 0.20, mach: 0.15, dist: 0.10, cost: 0.35, prio: 0.10, crop: 0.10 };
    case 'fastest_solution':
      return { time: 0.35, mach: 0.20, dist: 0.15, cost: 0.10, prio: 0.10, crop: 0.10 };
    case 'max_economic_value':
      return { time: 0.15, mach: 0.15, dist: 0.15, cost: 0.20, prio: 0.25, crop: 0.10 };
    case 'soil_health':
      return { time: 0.15, mach: 0.15, dist: 0.10, cost: 0.15, prio: 0.35, crop: 0.10 };
    default:
      return { time: 0.25, mach: 0.15, dist: 0.10, cost: 0.20, prio: 0.15, crop: 0.15 };
  }
}

function matchesOwnedMachinery(owned: string, pathwayId: string): boolean {
  if (pathwayId === 'in_situ_incorporation') {
    return owned === 'happy_seeder' || owned === 'super_sms';
  }
  if (pathwayId === 'ex_situ_baling' || pathwayId === 'biomass_utilization') {
    return owned === 'baler';
  }
  return false;
}

/**
 * Pure Deterministic Solver:
 * 1. Evaluates Hard Feasibility Constraints
 * 2. Computes Multi-factor Transparent Suitability Scores for Feasible Pathways
 * 3. Sorts and Ranks Candidates based on Genuine Calculated Scores
 */
export function evaluateAssessment(assessment: AssessmentInput): DecisionResult {
  const windowDays = assessment.windowDays;
  const acreage = assessment.acreage > 0 ? assessment.acreage : 5;
  const weights = getPriorityWeights(assessment.farmerPriority);

  const evaluatedPathways: ScoredPathway[] = SEED_PATHWAYS.map(pathway => {
    // --- STEP 1: HARD FEASIBILITY CONSTRAINTS ---
    let feasible = true;
    let exclusionReason: string | undefined;
    let exclusionReasonHi: string | undefined;

    // Constraint 1: Crop Compatibility
    if (!pathway.supportedCrops.includes(assessment.crop)) {
      feasible = false;
      exclusionReason = `Crop ${assessment.crop.toUpperCase()} is not physically suited for ${pathway.name}.`;
      exclusionReasonHi = `फसल ${assessment.crop} इस प्रबंधन प्रक्रिया के लिए उपयुक्त नहीं है।`;
    }

    // Constraint 2: Sowing Time Window Boundary
    const requiredDays = Math.max(pathway.minimumTimeWindowDays, pathway.turnaroundDays);
    if (feasible && windowDays < requiredDays) {
      feasible = false;
      exclusionReason = `Requires a minimum of ${requiredDays} days before next sowing, but only ${windowDays} days are available.`;
      exclusionReasonHi = `इस विकल्प के लिए बुवाई से पहले न्यूनतम ${requiredDays} दिन चाहिए, जबकि केवल ${windowDays} दिन उपलब्ध हैं।`;
    }

    // Constraint 3: Resource Search & Distance Radius
    const hasSuitableMachinery = matchesOwnedMachinery(assessment.machineryOwned, pathway.id);
    const requiresProvider = pathway.requiresChcIfNoMachinery && !hasSuitableMachinery;
    const nearestInfo = requiresProvider ? findNearestResourceForPathway(assessment.district, pathway.id) : null;
    const nearestResource = nearestInfo?.resource;
    const distanceKm = nearestInfo?.distanceKm ?? null;

    if (feasible && requiresProvider && !nearestInfo) {
      feasible = false;
      exclusionReason = 'No compatible equipment provider was found in the sample directory.';
      exclusionReasonHi = 'नमूना निर्देशिका में उपयुक्त मशीनरी प्रदाता नहीं मिला।';
    } else if (feasible && nearestInfo && nearestInfo.distanceKm > pathway.maximumPracticalDistanceKm) {
      feasible = false;
      exclusionReason = `The nearest listed provider is ${nearestInfo.distanceKm} km in a straight line from the district centre, beyond the ${pathway.maximumPracticalDistanceKm} km limit.`;
      exclusionReasonHi = `निकटतम सूचीबद्ध प्रदाता जिला केंद्र से सीधी दूरी में ${nearestInfo.distanceKm} किमी दूर है, जो ${pathway.maximumPracticalDistanceKm} किमी की सीमा से अधिक है।`;
    }

    // Cost estimation
    const avgCostPerAcre = Math.round((pathway.estimatedCostPerAcre.min + pathway.estimatedCostPerAcre.max) / 2);
    const totalCostINR = Math.round(avgCostPerAcre * acreage);

    // If not feasible, assign 0 score and return immediately with reason
    if (!feasible) {
      return {
        pathway,
        feasible: false,
        exclusionReason,
        exclusionReasonHi,
        suitabilityScore: 0,
        estimatedCostTotalINR: totalCostINR,
        estimatedCostPerAcreINR: avgCostPerAcre,
        nearestResource,
        distanceKm,
        turnaroundDays: pathway.turnaroundDays,
        scoringFactors: { timeScore: 0, machineryScore: 0, distanceScore: 0, costScore: 0, priorityScore: 0, cropScore: 0 },
        keyRationale: [],
        keyRationaleHi: [],
        isRecommended: false,
      };
    }

    // --- STEP 2: TRANSPARENT SCORING FOR FEASIBLE PATHWAYS ---
    // 1. Time Suitability Factor (0.2 to 1.0)
    let timeScore = 0.5;
    if (pathway.speedCategory === 'urgent' && windowDays <= 12) {
      timeScore = 0.95; // Perfect fit for tight harvest
    } else if (pathway.speedCategory === 'urgent') {
      timeScore = 0.85;
    } else if (pathway.speedCategory === 'moderate' && windowDays >= 10) {
      timeScore = 0.85;
    } else if (pathway.speedCategory === 'moderate') {
      timeScore = 0.65;
    } else if (pathway.speedCategory === 'slow' && windowDays >= 22) {
      timeScore = 0.90;
    } else {
      timeScore = 0.40;
    }

    // 2. Machinery Match Factor (0.3 to 1.0)
    let machineryScore = 0.6;
    if (matchesOwnedMachinery(assessment.machineryOwned, pathway.id)) {
      machineryScore = 1.0; // Owns exact gear
    } else if (assessment.machineryOwned === 'tractor_standard') {
      machineryScore = 0.85; // Can hitch hired implements
    } else if (distanceKm !== null && distanceKm <= 12) {
      machineryScore = 0.80; // Nearby CHC available
    } else {
      machineryScore = 0.60;
    }

    // 3. Proximity / Distance Factor (0.2 to 1.0)
    const distanceScore = distanceKm === null ? 1 : Math.max(0.2, 1 - distanceKm / (pathway.maximumPracticalDistanceKm * 1.2));

    // 4. Operational Cost Factor (0.2 to 1.0 - lower cost = higher score)
    const costScore = Math.max(0.2, Math.min(1.0, 1.0 - ((avgCostPerAcre - 500) / 2000)));

    // 5. Crop Affinity Factor (0.7 to 1.0)
    const cropScore = assessment.crop === 'paddy' ? 0.95 : 0.85;

    // 6. Farmer Priority Factor (0.3 to 1.0)
    let priorityScore = 0.5;
    if (assessment.farmerPriority === 'lowest_cost') {
      priorityScore = pathway.estimatedCostPerAcre.min < 1200 ? 0.95 : pathway.estimatedCostPerAcre.min <= 1500 ? 0.80 : 0.50;
    } else if (assessment.farmerPriority === 'fastest_solution') {
      priorityScore = pathway.speedCategory === 'urgent' ? 0.98 : pathway.speedCategory === 'moderate' ? 0.65 : 0.30;
    } else if (assessment.farmerPriority === 'max_economic_value') {
      priorityScore = pathway.economicValueCategory === 'high' ? 0.98 : pathway.economicValueCategory === 'neutral' ? 0.65 : 0.40;
    } else if (assessment.farmerPriority === 'soil_health') {
      priorityScore = pathway.soilBenefitCategory === 'high' ? 0.98 : 0.35;
    }

    // Weighted suitability formulation
    const compositeScore =
      (timeScore * weights.time) +
      (machineryScore * weights.mach) +
      (distanceScore * weights.dist) +
      (costScore * weights.cost) +
      (priorityScore * weights.prio) +
      (cropScore * weights.crop);

    const suitabilityScore = Math.round(Math.min(96, Math.max(25, compositeScore * 100)));

    // Build structured rationale
    const keyRationale: string[] = [];
    const keyRationaleHi: string[] = [];

    if (timeScore >= 0.8) {
      keyRationale.push(`Turnaround of ~${pathway.turnaroundDays} days fits safely within your ${windowDays}-day sowing window.`);
      keyRationaleHi.push(`~${pathway.turnaroundDays} दिन का समय आपकी ${windowDays} दिन की बुवाई सीमा के पूर्णतः अनुकूल है।`);
    }

    if (nearestResource) {
      const sample = nearestResource.verificationStatus === 'demonstration_sample';
      keyRationale.push(`${nearestResource.name} (${sample ? 'demo listing' : 'public listing'}) is approximately ${distanceKm} km in a straight line from the district centre. Confirm availability.`);
      keyRationaleHi.push(`${nearestResource.nameHi} (${sample ? 'नमूना सूची' : 'सार्वजनिक सूची'}) जिला केंद्र से लगभग ${distanceKm} किमी की सीधी दूरी पर है। उपलब्धता की पुष्टि करें।`);
    }

    keyRationale.push(`Acreage-based estimate: ₹${avgCostPerAcre}/acre. Actual rates may vary.`);
    keyRationaleHi.push(`क्षेत्रफल आधारित अनुमान: ₹${avgCostPerAcre}/एकड़। वास्तविक दरें अलग हो सकती हैं।`);

    return {
      pathway,
      feasible: true,
      suitabilityScore,
      estimatedCostTotalINR: totalCostINR,
      estimatedCostPerAcreINR: avgCostPerAcre,
      nearestResource,
      distanceKm,
      turnaroundDays: pathway.turnaroundDays,
      scoringFactors: { timeScore, machineryScore, distanceScore, costScore, priorityScore, cropScore },
      keyRationale,
      keyRationaleHi,
      isRecommended: false,
    };
  });

  // Separate feasible vs excluded pathways
  const feasiblePathways = evaluatedPathways
    .filter(p => p.feasible)
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  const excludedPathways = evaluatedPathways.filter(p => !p.feasible);

  const best = feasiblePathways[0];
  const primaryRecommendation = best ? { ...best, isRecommended: true } : null;
  const alternativeOptions = feasiblePathways.slice(1);
  const whyThisOption = best ? [
    `Estimated turnaround: ${best.turnaroundDays} days within a ${windowDays}-day sowing window.`,
    ...best.keyRationale,
  ] : [];
  const whyThisOptionHi = best ? [
    `अनुमानित अवधि ${best.turnaroundDays} दिन है और बुवाई के लिए ${windowDays} दिन उपलब्ध हैं।`,
    ...best.keyRationaleHi,
  ] : [];

  return {
    assessment,
    timestamp: new Date().toISOString(),
    primaryRecommendation,
    alternativeOptions,
    excludedPathways,
    explanation: {
      summary: best
        ? `For ${assessment.residueTonnes} tonnes of ${assessment.crop} residue on ${acreage} acres, ${best.pathway.name} ranks first for your ${windowDays}-day window.`
        : 'No feasible option. Review the exclusions and adjust your assessment if your conditions change.',
      summaryHi: best
        ? `${acreage} एकड़ में ${assessment.residueTonnes} टन अवशेष और ${windowDays} दिन की अवधि के लिए ${best.pathway.nameHi} पहले स्थान पर है।`
        : 'कोई व्यवहार्य विकल्प नहीं। कारण देखें और स्थिति बदलने पर आकलन संपादित करें।',
      whyThisOption,
      whyThisOptionHi,
      importantConstraints: ['Confirm local rates and equipment availability before starting.'],
      importantConstraintsHi: ['काम शुरू करने से पहले स्थानीय दरों और मशीनरी की उपलब्धता की पुष्टि करें।'],
      dataAssumptions: ['Costs are per-acre benchmarks. Provider distances are straight-line estimates from district centres.'],
      dataAssumptionsHi: ['लागत प्रति एकड़ की नमूना दर पर आधारित है। दूरी जिला केंद्र से सीधी दूरी का अनुमान है।'],
    },
  };
}
