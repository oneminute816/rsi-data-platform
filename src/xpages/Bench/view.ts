export type SkillChoice = {
  id: string;
  label: string;
};

export const skillLabels: Record<string, string> = {
  "validate-input": "输入检查",
  "validate-output": "结果检查",
  "count-positive-countries": "条件计数",
  "tariff-range-lookup": "区间查表",
  "lookup-latest-dated-item": "日期区间查找",
  "sum-date-text-match": "条件求和",
  "extract-between-markers": "文本提取",
  "transpose-duplicate-groups": "跨表转置",
  "filter-date-rows": "日期筛选",
  "split-positive-negative": "按符号拆表",
  "priority-sort-deduplicate": "排序去重",
  "delete-matching-rows": "匹配删除",
  "text-date-only": "文本日期筛选",
};

export function buildView(taskId: string, skills: SkillChoice[]) {
  return {
    id: `spreadsheetbench-${taskId}`,
    elements: skills.map((skill, index) => {
      const x = 120 + index * 240;
      const y = 240;
      return {
        id: skill.id,
        name: skill.label,
        type: "model",
        color: skill.id === "text-date-only" ? "#df8d6d" : "#45a8a2",
        x,
        y,
        select: false,
        locked: false,
        pendant: {
          data: {
            type: "model",
            detail: {
              id: skill.id,
              skillId: skill.id,
              model: { id: skill.id, modelTitle: skill.label, name: skill.id, fields: [] },
              component: { id: skill.id, modelId: skill.id, isCollapse: false, x, y },
              fields: [],
              size: { width: 150, height: 65 },
            },
          },
        },
      };
    }),
    links: skills.slice(1).map((skill, index) => ({
      id: `link-${index}`,
      name: "依赖",
      type: "relation",
      color: "#3b8991",
      points: [
        { x: 270 + index * 240, y: 270 },
        { x: 360 + index * 240, y: 270 },
      ],
      fromElementId: skills[index].id,
      toElementId: skill.id,
    })),
  };
}

export type BenchView = ReturnType<typeof buildView>;

export function parseApprovedView(candidate: unknown, taskId: string, requiredSkill: string) {
  const view = candidate as BenchView;
  if (!view || view.id !== `spreadsheetbench-${taskId}` ||
      !Array.isArray(view.elements) || !Array.isArray(view.links)) {
    throw new Error(`案例 ${taskId} 的画布结构无效`);
  }
  const skillIds = view.elements.map((element) => element?.pendant?.data?.detail?.skillId);
  const requiredOrder = ["validate-input", requiredSkill, "validate-output"];
  if (skillIds.length !== requiredOrder.length ||
      skillIds.some((id, index) => id !== requiredOrder[index]) ||
      view.links.length !== requiredOrder.length - 1 ||
      view.links.some((link, index) =>
        link?.fromElementId !== view.elements[index].id ||
        link?.toElementId !== view.elements[index + 1].id)) {
    throw new Error(`案例 ${taskId} 的 Skill 顺序或依赖无效`);
  }
  return {
    view,
    skills: skillIds.map((id) => ({ id, label: skillLabels[id] })),
  };
}
