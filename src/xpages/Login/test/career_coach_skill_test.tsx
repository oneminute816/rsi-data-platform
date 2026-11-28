/**
 * 演示：将四个独立技能编排成「智能求职教练」复合技能（仅设计稿，未实现运行时）
 *
 * 设计说明
 * - 场景：面向在校生的求职辅导，把“简历解析 / 岗位匹配 / 面试模拟 / 复盘报告”四个技能
 *   编排成一个可被整体调用的新技能，学生只需一次提问即可走完全流程。
 * - 编排角色
 *   · careerCoachCompositeSkill：复合技能（编排者），持有编排模式、触发方式等元信息。
 *   · resumeParsingSkill / jobMatchingSkill / interviewSimulationSkill / reviewReportSkill：
 *     被编排的子技能，通过 compositeId 挂在复合技能下。
 * - 编排策略：串行主干 + 数据依赖
 *   · 步骤 1 简历解析 → 步骤 2 岗位匹配 → 步骤 3 面试模拟 → 步骤 4 复盘报告。
 *   · 相邻技能之间通过“输出 → 输入”字段建立数据依赖（见下方 dependency 连线）。
 * - 可视化沿用 test 目录约定：元素 type=model，连线 type=relation，
 *   编排关系用 ONE2MANY（一个复合技能包含多个子技能），
 *   数据依赖用 ONE2ONE（上一步输出直接作为下一步输入）。
 */

const familyId = 'com.horsecoder.skill';

// 复合技能（新技能）
const coachId = `@${familyId}/careerCoachCompositeSkill`;
// 被编排的四个子技能
const resumeSkillId = `@${familyId}/resumeParsingSkill`;
const matchSkillId = `@${familyId}/jobMatchingSkill`;
const interviewSkillId = `@${familyId}/interviewSimulationSkill`;
const reviewSkillId = `@${familyId}/reviewReportSkill`;

// 编排关系（复合技能 → 子技能）
const coachOrchestrateResumeId = `@${familyId}/careerCoachOrchestrateResume`;
const coachOrchestrateMatchId = `@${familyId}/careerCoachOrchestrateMatch`;
const coachOrchestrateInterviewId = `@${familyId}/careerCoachOrchestrateInterview`;
const coachOrchestrateReviewId = `@${familyId}/careerCoachOrchestrateReview`;

// 数据依赖（子技能 → 子技能）
const resumeToMatchId = `@${familyId}/resumeToJobMatchFlow`;
const matchToInterviewId = `@${familyId}/jobMatchToInterviewFlow`;
const interviewToReviewId = `@${familyId}/interviewToReviewFlow`;

const gmtCreate = {
  notes: '创建时间',
  editable: false,
  defaultValue: 'current_timestamp()',
  notnull: true,
  name: 'gmtCreate',
  length: '0',
  type: 'DateTime',
  fieldTitle: '创建时间',
  filterTypes: ['between'],
};
const gmtUpdate = {
  notes: '更新时间',
  editable: false,
  defaultValue: 'current_timestamp()',
  extra: 'ON UPDATE current_timestamp()',
  notnull: true,
  name: 'gmtUpdate',
  length: '0',
  type: 'DateTime',
  fieldTitle: '更新时间',
  filterTypes: ['between'],
};

const coachFields = [
  { notes: '复合技能ID', name: 'id', length: '32', type: 'String', fieldTitle: '复合技能ID' },
  { notes: '技能名称', editable: true, notnull: true, name: 'skillName', length: '64', type: 'String', fieldTitle: '技能名称', filterTypes: ['equal'] },
  { notes: '技能描述', editable: true, notnull: false, name: 'skillDescription', length: '512', type: 'String', fieldTitle: '技能描述' },
  { notes: '编排模式', editable: true, notnull: true, name: 'orchestrateMode', length: '32', type: 'String', fieldTitle: '编排模式', filterTypes: ['equal'] },
  { notes: '子技能数量', editable: true, notnull: false, name: 'childSkillCount', length: '11', type: 'Integer', fieldTitle: '子技能数量' },
  { notes: '触发方式', editable: true, notnull: false, name: 'trigger', length: '64', type: 'String', fieldTitle: '触发方式', filterTypes: ['equal'] },
  { ...gmtCreate },
  { ...gmtUpdate },
];

const resumeFields = [
  { notes: '简历解析技能ID', name: 'id', length: '32', type: 'String', fieldTitle: '简历解析技能ID' },
  { notes: '所属复合技能ID', editable: true, notnull: true, name: 'compositeId', length: '32', type: 'String', fieldTitle: '所属复合技能ID', filterTypes: ['equal', 'in'] },
  { notes: '技能名称', editable: true, notnull: true, name: 'skillName', length: '64', type: 'String', fieldTitle: '技能名称', filterTypes: ['equal'] },
  { notes: '技能说明', editable: true, notnull: false, name: 'skillDescription', length: '512', type: 'String', fieldTitle: '技能说明' },
  { notes: '输入示例', editable: true, notnull: false, name: 'inputHint', length: '256', type: 'String', fieldTitle: '输入示例' },
  { notes: '输出候选人画像（JSON：学历/经历/技能/短板）', editable: true, notnull: false, name: 'outputProfile', length: '512', type: 'String', fieldTitle: '输出候选人画像' },
  { notes: '编排顺序', editable: true, notnull: true, name: 'stepOrder', length: '11', type: 'Integer', fieldTitle: '编排顺序' },
  { ...gmtCreate },
  { ...gmtUpdate },
];

const matchFields = [
  { notes: '岗位匹配技能ID', name: 'id', length: '32', type: 'String', fieldTitle: '岗位匹配技能ID' },
  { notes: '所属复合技能ID', editable: true, notnull: true, name: 'compositeId', length: '32', type: 'String', fieldTitle: '所属复合技能ID', filterTypes: ['equal', 'in'] },
  { notes: '技能名称', editable: true, notnull: true, name: 'skillName', length: '64', type: 'String', fieldTitle: '技能名称', filterTypes: ['equal'] },
  { notes: '技能说明', editable: true, notnull: false, name: 'skillDescription', length: '512', type: 'String', fieldTitle: '技能说明' },
  { notes: '输入候选人画像', editable: true, notnull: false, name: 'inputProfile', length: '512', type: 'String', fieldTitle: '输入候选人画像' },
  { notes: '匹配分阈值（低于阈值的岗位不进入复试）', editable: true, notnull: false, name: 'matchThreshold', length: '11', type: 'Integer', fieldTitle: '匹配分阈值' },
  { notes: '输出岗位匹配清单（含匹配度与理由）', editable: true, notnull: false, name: 'outputMatchResult', length: '512', type: 'String', fieldTitle: '输出岗位匹配清单' },
  { notes: '编排顺序', editable: true, notnull: true, name: 'stepOrder', length: '11', type: 'Integer', fieldTitle: '编排顺序' },
  { ...gmtCreate },
  { ...gmtUpdate },
];

const interviewFields = [
  { notes: '面试模拟技能ID', name: 'id', length: '32', type: 'String', fieldTitle: '面试模拟技能ID' },
  { notes: '所属复合技能ID', editable: true, notnull: true, name: 'compositeId', length: '32', type: 'String', fieldTitle: '所属复合技能ID', filterTypes: ['equal', 'in'] },
  { notes: '技能名称', editable: true, notnull: true, name: 'skillName', length: '64', type: 'String', fieldTitle: '技能名称', filterTypes: ['equal'] },
  { notes: '技能说明', editable: true, notnull: false, name: 'skillDescription', length: '512', type: 'String', fieldTitle: '技能说明' },
  { notes: '输入候选人画像与目标岗位', editable: true, notnull: false, name: 'inputProfile', length: '512', type: 'String', fieldTitle: '输入候选人画像与岗位' },
  { notes: '每轮题目数量', editable: true, notnull: false, name: 'questionCount', length: '11', type: 'Integer', fieldTitle: '题目数量' },
  { notes: '输出面试题与追问', editable: true, notnull: false, name: 'outputQuestions', length: '512', type: 'String', fieldTitle: '输出面试题与追问' },
  { notes: '输出面试记录与评分', editable: true, notnull: false, name: 'outputInterviewRecord', length: '512', type: 'String', fieldTitle: '输出面试记录与评分' },
  { notes: '编排顺序', editable: true, notnull: true, name: 'stepOrder', length: '11', type: 'Integer', fieldTitle: '编排顺序' },
  { ...gmtCreate },
  { ...gmtUpdate },
];

const reviewFields = [
  { notes: '复盘报告技能ID', name: 'id', length: '32', type: 'String', fieldTitle: '复盘报告技能ID' },
  { notes: '所属复合技能ID', editable: true, notnull: true, name: 'compositeId', length: '32', type: 'String', fieldTitle: '所属复合技能ID', filterTypes: ['equal', 'in'] },
  { notes: '技能名称', editable: true, notnull: true, name: 'skillName', length: '64', type: 'String', fieldTitle: '技能名称', filterTypes: ['equal'] },
  { notes: '技能说明', editable: true, notnull: false, name: 'skillDescription', length: '512', type: 'String', fieldTitle: '技能说明' },
  { notes: '输入全流程记录', editable: true, notnull: false, name: 'inputRecords', length: '512', type: 'String', fieldTitle: '输入全流程记录' },
  { notes: '报告格式（Markdown / PDF）', editable: true, notnull: false, name: 'reportFormat', length: '32', type: 'String', fieldTitle: '报告格式' },
  { notes: '输出复盘报告（改进建议 + 下一步计划）', editable: true, notnull: false, name: 'outputReport', length: '512', type: 'String', fieldTitle: '输出复盘报告' },
  { notes: '编排顺序', editable: true, notnull: true, name: 'stepOrder', length: '11', type: 'Integer', fieldTitle: '编排顺序' },
  { ...gmtCreate },
  { ...gmtUpdate },
];

/**
 * 新技能的技能卡（配合下方画布数据描述这个复合技能本身）
 */
export const career_coach_skill_spec = {
  id: coachId,
  name: '智能求职教练（复合技能）',
  version: '0.1.0',
  status: '设计稿',
  description:
    '把简历解析、岗位匹配、面试模拟、复盘报告四个技能编排为一条可整体调用的求职辅导链路，'
    + '学生只需提供简历与目标岗位，即可获得从诊断、匹配、演练到复盘的完整建议。',
  whenToUse: [
    '学生准备投递实习/校招，需要先判断简历竞争力',
    '已有目标岗位，需要匹配度分析与面试演练',
    '面试结束后需要结构化复盘与改进计划',
  ],
  orchestration: {
    mode: 'serial',
    steps: [
      { order: 1, skillId: resumeSkillId, action: '解析简历，产出候选人画像与短板清单' },
      { order: 2, skillId: matchSkillId, action: '基于画像检索岗位并给出匹配度与理由' },
      { order: 3, skillId: interviewSkillId, action: '围绕目标岗位生成面试题、追问并模拟评分' },
      { order: 4, skillId: reviewSkillId, action: '汇总全流程记录，输出复盘报告与下一步计划' },
    ],
  },
  input: ['候选人简历（PDF / Word）', '目标岗位 JD', '面试时间与轮次偏好'],
  output: ['候选人画像', '岗位匹配清单', '模拟面试记录与评分', '复盘报告'],
  guardrails: ['简历中的手机号、证件号等敏感信息脱敏后再落库', '匹配结论作为参考，不替代学生自主决策'],
};

export const career_coach_skill_test = {
  id: 'horsecoder',
  elements: [
    {
      id: coachId,
      name: '智能求职教练·复合技能',
      type: 'model',
      color: '#ffc53d',
      x: 800,
      y: 75,
      select: false,
      locked: false,
      pendant: {
        data: {
          type: 'model',
          detail: {
            id: coachId,
            model: {
              module: 'sys', modelTitle: '智能求职教练·复合技能', name: 'careerCoachCompositeSkill',
              id: coachId, pk: ['id'], fields: coachFields, order: 'gmtCreate desc',
            },
            component: { id: coachId, modelId: coachId, isCollapse: false, x: 800, y: 75 },
            fields: coachFields.map((field) => ({ field })),
            familyId,
            thirdParty: false,
            size: { width: 125, height: 75 },
          },
        },
      },
    },
    {
      id: resumeSkillId,
      name: '简历解析技能',
      type: 'model',
      color: '#5cdbd3',
      x: 275,
      y: 375,
      select: false,
      locked: false,
      pendant: {
        data: {
          type: 'model',
          detail: {
            id: resumeSkillId,
            model: {
              module: 'sys', modelTitle: '简历解析技能', name: 'resumeParsingSkill',
              id: resumeSkillId, pk: ['id'], fields: resumeFields, order: 'gmtCreate desc',
            },
            component: { id: resumeSkillId, modelId: resumeSkillId, isCollapse: false, x: 275, y: 375 },
            fields: resumeFields.map((field) => ({ field })),
            familyId,
            thirdParty: false,
            size: { width: 125, height: 75 },
          },
        },
      },
    },
    {
      id: matchSkillId,
      name: '岗位匹配技能',
      type: 'model',
      color: '#95de64',
      x: 625,
      y: 375,
      select: false,
      locked: false,
      pendant: {
        data: {
          type: 'model',
          detail: {
            id: matchSkillId,
            model: {
              module: 'sys', modelTitle: '岗位匹配技能', name: 'jobMatchingSkill',
              id: matchSkillId, pk: ['id'], fields: matchFields, order: 'gmtCreate desc',
            },
            component: { id: matchSkillId, modelId: matchSkillId, isCollapse: false, x: 625, y: 375 },
            fields: matchFields.map((field) => ({ field })),
            familyId,
            thirdParty: false,
            size: { width: 125, height: 75 },
          },
        },
      },
    },
    {
      id: interviewSkillId,
      name: '面试模拟技能',
      type: 'model',
      color: '#69b1ff',
      x: 975,
      y: 375,
      select: false,
      locked: false,
      pendant: {
        data: {
          type: 'model',
          detail: {
            id: interviewSkillId,
            model: {
              module: 'sys', modelTitle: '面试模拟技能', name: 'interviewSimulationSkill',
              id: interviewSkillId, pk: ['id'], fields: interviewFields, order: 'gmtCreate desc',
            },
            component: { id: interviewSkillId, modelId: interviewSkillId, isCollapse: false, x: 975, y: 375 },
            fields: interviewFields.map((field) => ({ field })),
            familyId,
            thirdParty: false,
            size: { width: 125, height: 75 },
          },
        },
      },
    },
    {
      id: reviewSkillId,
      name: '复盘报告技能',
      type: 'model',
      color: '#b37feb',
      x: 1325,
      y: 375,
      select: false,
      locked: false,
      pendant: {
        data: {
          type: 'model',
          detail: {
            id: reviewSkillId,
            model: {
              module: 'sys', modelTitle: '复盘报告技能', name: 'reviewReportSkill',
              id: reviewSkillId, pk: ['id'], fields: reviewFields, order: 'gmtCreate desc',
            },
            component: { id: reviewSkillId, modelId: reviewSkillId, isCollapse: false, x: 1325, y: 375 },
            fields: reviewFields.map((field) => ({ field })),
            familyId,
            thirdParty: false,
            size: { width: 125, height: 75 },
          },
        },
      },
    },
  ],
  links: [
    // 编排关系：复合技能包含四个子技能
    {
      id: coachOrchestrateResumeId,
      name: '编排·简历解析',
      color: '#ffa940',
      type: 'relation',
      points: [
        { x: 862.5, y: 150 },
        { x: 862.5, y: 250 },
        { x: 337.5, y: 250 },
        { x: 337.5, y: 375 },
      ],
      fromElementId: coachId,
      toElementId: resumeSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: coachOrchestrateResumeId,
            relation: {
              relationType: 'ONE2MANY',
              modelMainKey: ['id'],
              relationName: 'careerCoachOrchestrateResume',
              modelMainId: coachId,
              modelRelatedKey: ['compositeId'],
              modelRelatedId: resumeSkillId,
              relationTitle: '职位教练编排简历解析技能',
              id: coachOrchestrateResumeId,
            },
            link: { id: coachOrchestrateResumeId, relationId: coachOrchestrateResumeId, color: '#ffa940', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    {
      id: coachOrchestrateMatchId,
      name: '编排·岗位匹配',
      color: '#ffa940',
      type: 'relation',
      points: [
        { x: 862.5, y: 150 },
        { x: 862.5, y: 250 },
        { x: 687.5, y: 250 },
        { x: 687.5, y: 375 },
      ],
      fromElementId: coachId,
      toElementId: matchSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: coachOrchestrateMatchId,
            relation: {
              relationType: 'ONE2MANY',
              modelMainKey: ['id'],
              relationName: 'careerCoachOrchestrateMatch',
              modelMainId: coachId,
              modelRelatedKey: ['compositeId'],
              modelRelatedId: matchSkillId,
              relationTitle: '职位教练编排岗位匹配技能',
              id: coachOrchestrateMatchId,
            },
            link: { id: coachOrchestrateMatchId, relationId: coachOrchestrateMatchId, color: '#ffa940', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    {
      id: coachOrchestrateInterviewId,
      name: '编排·面试模拟',
      color: '#ffa940',
      type: 'relation',
      points: [
        { x: 862.5, y: 150 },
        { x: 862.5, y: 250 },
        { x: 1037.5, y: 250 },
        { x: 1037.5, y: 375 },
      ],
      fromElementId: coachId,
      toElementId: interviewSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: coachOrchestrateInterviewId,
            relation: {
              relationType: 'ONE2MANY',
              modelMainKey: ['id'],
              relationName: 'careerCoachOrchestrateInterview',
              modelMainId: coachId,
              modelRelatedKey: ['compositeId'],
              modelRelatedId: interviewSkillId,
              relationTitle: '职位教练编排面试模拟技能',
              id: coachOrchestrateInterviewId,
            },
            link: { id: coachOrchestrateInterviewId, relationId: coachOrchestrateInterviewId, color: '#ffa940', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    {
      id: coachOrchestrateReviewId,
      name: '编排·复盘报告',
      color: '#ffa940',
      type: 'relation',
      points: [
        { x: 862.5, y: 150 },
        { x: 862.5, y: 250 },
        { x: 1387.5, y: 250 },
        { x: 1387.5, y: 375 },
      ],
      fromElementId: coachId,
      toElementId: reviewSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: coachOrchestrateReviewId,
            relation: {
              relationType: 'ONE2MANY',
              modelMainKey: ['id'],
              relationName: 'careerCoachOrchestrateReview',
              modelMainId: coachId,
              modelRelatedKey: ['compositeId'],
              modelRelatedId: reviewSkillId,
              relationTitle: '职位教练编排复盘报告技能',
              id: coachOrchestrateReviewId,
            },
            link: { id: coachOrchestrateReviewId, relationId: coachOrchestrateReviewId, color: '#ffa940', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    // 数据依赖：上一步输出作为下一步输入
    {
      id: resumeToMatchId,
      name: '画像→岗位匹配',
      color: '#13c2c2',
      type: 'relation',
      points: [
        { x: 400, y: 412.5 },
        { x: 512.5, y: 412.5 },
        { x: 625, y: 412.5 },
      ],
      fromElementId: resumeSkillId,
      toElementId: matchSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: resumeToMatchId,
            relation: {
              relationType: 'ONE2ONE',
              modelMainKey: ['outputProfile'],
              relationName: 'resumeProfileToJobMatch',
              modelMainId: resumeSkillId,
              modelRelatedKey: ['inputProfile'],
              modelRelatedId: matchSkillId,
              relationTitle: '简历画像作为岗位匹配的输入',
              id: resumeToMatchId,
            },
            link: { id: resumeToMatchId, relationId: resumeToMatchId, color: '#13c2c2', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    {
      id: matchToInterviewId,
      name: '匹配→面试模拟',
      color: '#13c2c2',
      type: 'relation',
      points: [
        { x: 750, y: 412.5 },
        { x: 862.5, y: 412.5 },
        { x: 975, y: 412.5 },
      ],
      fromElementId: matchSkillId,
      toElementId: interviewSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: matchToInterviewId,
            relation: {
              relationType: 'ONE2ONE',
              modelMainKey: ['outputMatchResult'],
              relationName: 'jobMatchToInterview',
              modelMainId: matchSkillId,
              modelRelatedKey: ['inputProfile'],
              modelRelatedId: interviewSkillId,
              relationTitle: '匹配结果驱动面试题生成',
              id: matchToInterviewId,
            },
            link: { id: matchToInterviewId, relationId: matchToInterviewId, color: '#13c2c2', points: [] },
            thirdParty: false,
          },
        },
      },
    },
    {
      id: interviewToReviewId,
      name: '面试记录→复盘',
      color: '#13c2c2',
      type: 'relation',
      points: [
        { x: 1100, y: 412.5 },
        { x: 1212.5, y: 412.5 },
        { x: 1325, y: 412.5 },
      ],
      fromElementId: interviewSkillId,
      toElementId: reviewSkillId,
      pendant: {
        data: {
          type: 'relation',
          detail: {
            id: interviewToReviewId,
            relation: {
              relationType: 'ONE2ONE',
              modelMainKey: ['outputInterviewRecord'],
              relationName: 'interviewRecordToReview',
              modelMainId: interviewSkillId,
              modelRelatedKey: ['inputRecords'],
              modelRelatedId: reviewSkillId,
              relationTitle: '面试记录汇总为复盘报告',
              id: interviewToReviewId,
            },
            link: { id: interviewToReviewId, relationId: interviewToReviewId, color: '#13c2c2', points: [] },
            thirdParty: false,
          },
        },
      },
    },
  ],
};
