"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Select, Spin } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, DownloadOutlined, ImportOutlined, PlayCircleOutlined, PlusOutlined, SaveOutlined, UndoOutlined } from "@ant-design/icons";
import Link from "next/link";
import VisualDiagram from "@horsecoder/visual-core";
import StandardModelEntityWrapper from "@/src/components/StandardModelEntity/wrapper";
import StandardModelLinkWrapper from "@/src/components/StandardModelLink/wrapper";
import { getView, setView } from "@/src/xpages/Login/handler/handler/diagramHandler";
import { buildView, parseApprovedView, skillLabels, type BenchView, type SkillChoice } from "./view";
import { flowRunFacade } from "@/flows/com.horsecoder.common.whuTalent.skillTesting.core/Run";
import styles from "./workspace.module.css";

type Task = {
  case_number: number;
  id: string;
  type: string;
  category: string;
  answer_position: string;
  skill: string;
  problem: string;
  failure: string;
};

type Case = {
  case: number;
  status: string;
  before: { passed: boolean; reason: string };
  after: { passed: boolean; reason: string } | null;
  steps: { skill: string; status: string; reason?: string }[];
};

type RunReport = { task: Task; cases: Case[]; passed: boolean; executor: string };
type GeneratedProposal = { case: number; task: string; model: string; order: string[]; reason: string; status: string };

export default function BenchWorkspace() {
  const diagramRef = useRef<any>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskId, setTaskId] = useState("");
  const [skills, setSkills] = useState<SkillChoice[]>([]);
  const [approvedView, setApprovedView] = useState<BenchView | null>(null);
  const [caseLoading, setCaseLoading] = useState(false);
  const [caseReload, setCaseReload] = useState(0);
  const [selectedSkill, setSelectedSkill] = useState("");
  const [report, setReport] = useState<RunReport | null>(null);
  const [proposal, setProposal] = useState<GeneratedProposal | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const task = tasks.find((item) => item.id === taskId);

  const canvasConfig = useMemo(() => ({
    toolbarConfig: [],
    elementConfig: { components: { model: { component: StandardModelEntityWrapper, minSize: { width: 150, height: 65 } } } },
    linkConfig: { components: { relation: { component: StandardModelLinkWrapper, hasArrow: true, showName: false } } },
    globalConfig: { gridSize: 25 },
  }), []);

  useEffect(() => {
    fetch("/skillTesting-core/api/bench/tasks")
      .then(async (response) => {
        if (!response.ok) throw new Error(`Task service returned ${response.status}`);
        return response.json();
      })
      .then(({ tasks: entries }: { tasks: Task[] }) => {
        setTasks(entries);
        setTaskId(entries[0]?.id || "");
      })
      .catch((cause) => setError(String(cause)));
  }, []);

  useEffect(() => {
    if (taskId && diagramRef.current) setView(diagramRef, approvedView ?? buildView(taskId, skills));
  }, [taskId, skills, approvedView]);

  useEffect(() => {
    const selectedTask = tasks.find((entry) => entry.id === taskId);
    if (!selectedTask) return;
    const controller = new AbortController();
    setCaseLoading(true);
    fetch(`/cases/case${selectedTask.case_number}.json`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`案例文件返回 ${response.status}`);
        return response.json();
      })
      .then((candidate: unknown) => {
        const approved = parseApprovedView(candidate, selectedTask.id, selectedTask.skill);
        setApprovedView(approved.view);
        setSkills(approved.skills);
        setReport(null);
        setProposal(null);
        setError("");
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(String(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCaseLoading(false);
      });
    return () => controller.abort();
  }, [taskId, tasks, caseReload]);

  const options = task ? ["validate-input", task.skill, "validate-output", ...(taskId === "17-35" ? ["text-date-only"] : [])] : [];

  function changeTask(value: string) {
    setTaskId(value);
    setApprovedView(null);
    setSkills([]);
    setSelectedSkill("");
    setReport(null);
    setProposal(null);
    setError("");
  }

  function addSkill() {
    if (!selectedSkill || skills.some((item) => item.id === selectedSkill)) return;
    setApprovedView(null);
    setSkills((previous) => [...previous, { id: selectedSkill, label: skillLabels[selectedSkill] }]);
    setSelectedSkill("");
    setReport(null);
    setProposal(null);
  }

  function moveSkill(index: number, direction: number) {
    const next = [...skills];
    const other = index + direction;
    if (other < 0 || other >= next.length) return;
    [next[index], next[other]] = [next[other], next[index]];
    setApprovedView(null);
    setSkills(next);
    setReport(null);
    setProposal(null);
  }

  function saveSnapshot() {
    if (!taskId) return;
    localStorage.setItem(`bench-view-${taskId}`, JSON.stringify(skills));
    setError("");
  }

  function restoreSnapshot() {
    const saved = localStorage.getItem(`bench-view-${taskId}`);
    if (!saved) {
      setError("此题尚无保存的结构");
      return;
    }
    try {
      const parsed = JSON.parse(saved) as SkillChoice[];
      if (!Array.isArray(parsed) || parsed.some((item) => !options.includes(item.id))) throw new Error("Saved structure is invalid");
      setApprovedView(null);
      setSkills(parsed);
      setReport(null);
      setProposal(null);
      setError("");
    } catch (cause) {
      setError(String(cause));
    }
  }

  function exportView() {
    const view = getView(diagramRef) ?? buildView(taskId, skills);
    const blob = new Blob([JSON.stringify(view, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `case${task?.case_number ?? taskId}-edited.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function loadGenerated() {
    if (!task) return;
    setCaseLoading(true);
    setError("");
    try {
      const [viewResponse, summaryResponse] = await Promise.all([
        fetch(`/generated/case${task.case_number}.json`),
        fetch("/generated/summary.json"),
      ]);
      if (!viewResponse.ok || !summaryResponse.ok) {
        throw new Error("尚无十题全部通过的 LLM 编排结果；请先运行后端仓库的编排脚本");
      }
      const candidate: unknown = await viewResponse.json();
      const summary = await summaryResponse.json() as GeneratedProposal[];
      const record = summary.find((entry) => entry.case === task.case_number && entry.task === task.id);
      if (!record || record.status !== "passed") throw new Error("LLM 编排记录与当前题目不一致");
      const generated = parseApprovedView(candidate, task.id, task.skill);
      if (generated.skills.some((skill, index) => skill.id !== record.order[index])) {
        throw new Error("LLM 编排记录与画布节点不一致");
      }
      setApprovedView(generated.view);
      setSkills(generated.skills);
      setProposal(record);
      setReport(null);
    } catch (cause) {
      setError(String(cause));
    } finally {
      setCaseLoading(false);
    }
  }

  async function run() {
    const view = getView(diagramRef);
    if (!view || !taskId) {
      setError("画布尚未就绪");
      return;
    }
    setLoading(true);
    setError("");
    setReport(null);
    try {
      const response = await flowRunFacade({ structure: JSON.stringify(view) });
      const payload = JSON.parse(response.result) as RunReport;
      if (payload.task?.id !== taskId || !Array.isArray(payload.cases)) {
        throw new Error("Spring Boot returned an invalid task result");
      }
      setReport(payload);
    } catch (cause) {
      setError(String(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.workspace}>
      <header className={styles.header}>
        <div className={styles.brand}><strong>SpreadsheetBench</strong><span>Skill 编排</span></div>
        <Link href="/demo" className={styles.backLink}>返回原演示</Link>
      </header>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <h1>任务编排</h1>
          <label className={styles.label} htmlFor="bench-task">题目</label>
          <Select id="bench-task" className={styles.fullWidth} value={taskId || undefined} onChange={changeTask} disabled={loading}
            options={tasks.map((entry) => ({ value: entry.id, label: `案例 ${entry.case_number} · ${entry.id} · ${entry.category}` }))} />
          {task && <div className={styles.taskDetail}><strong>{task.problem}</strong><span>{task.type} · {task.answer_position}</span></div>}
          <h2>Skill 顺序</h2>
          <div className={styles.addRow}>
            <Select className={styles.skillSelect} placeholder="选择 Skill" value={selectedSkill || undefined} onChange={setSelectedSkill}
              options={options.filter((id) => !skills.some((item) => item.id === id)).map((id) => ({ value: id, label: skillLabels[id] }))} />
            <Button icon={<PlusOutlined />} title="添加 Skill" aria-label="添加 Skill" onClick={addSkill} disabled={!selectedSkill} />
          </div>
          <ol className={styles.skillList}>
            {skills.map((skill, index) => <li key={skill.id}>
              <span className={styles.skillNumber}>{index + 1}</span><span className={styles.skillName}>{skill.label}</span>
              <Button type="text" size="small" icon={<ArrowUpOutlined />} title="上移" aria-label={`上移 ${skill.label}`} disabled={index === 0} onClick={() => moveSkill(index, -1)} />
              <Button type="text" size="small" icon={<ArrowDownOutlined />} title="下移" aria-label={`下移 ${skill.label}`} disabled={index === skills.length - 1} onClick={() => moveSkill(index, 1)} />
              <Button type="text" size="small" danger icon={<DeleteOutlined />} title="停用 Skill" aria-label={`停用 ${skill.label}`} onClick={() => { setApprovedView(null); setSkills(skills.filter((item) => item.id !== skill.id)); setReport(null); setProposal(null); }} />
            </li>)}
          </ol>
          <div className={styles.snapshotActions}>
            <Button icon={<ImportOutlined />} title="重新载入案例 JSON" onClick={() => setCaseReload((value) => value + 1)} disabled={!taskId || loading}>载入案例</Button>
            <Button onClick={loadGenerated} disabled={!taskId || loading || caseLoading}>载入 LLM 编排</Button>
            <Button icon={<SaveOutlined />} title="保存结构快照" onClick={saveSnapshot}>保存</Button>
            <Button icon={<UndoOutlined />} title="恢复结构快照" onClick={restoreSnapshot}>恢复</Button>
            <Button icon={<DownloadOutlined />} title="导出画布结构" onClick={exportView}>导出</Button>
          </div>
          {proposal && <p className={styles.proposal}>LLM 建议：{proposal.model}<br />{proposal.order.join(" → ")}<br />理由：{proposal.reason}</p>}
        </aside>
        <section className={styles.canvasArea} aria-label="Skill 画布">
            <div className={styles.canvasToolbar}><span>{task ? `案例 ${task.case_number} · ${taskId}` : "未选择题目"}</span><Button type="primary" icon={<PlayCircleOutlined />} loading={loading || caseLoading} disabled={!skills.length || caseLoading} onClick={run}>运行三例</Button></div>
          <div className={styles.canvas}><VisualDiagram ref={diagramRef} canvasConfig={canvasConfig} /></div>
        </section>
        <aside className={styles.results}>
          <h2>运行反馈</h2>
          {loading && <div className={styles.loading}><Spin /><span>正在重算并评分</span></div>}
          {error && <p className={styles.error}>{error}</p>}
          {report && <>
            <small>{report.executor}</small>
            <div className={report.passed ? styles.passed : styles.failed}>{report.passed ? "3 / 3 通过" : `${report.cases.filter((item) => item.after?.passed).length} / 3 通过`}</div>
            {report.cases.map((item) => <div key={item.case} className={styles.caseRow}>
              <strong>用例 {item.case}</strong>
              <span>修复前：{item.before.passed ? "通过" : "失败"}</span>
              <span>修复后：{item.after ? (item.after.passed ? "通过" : "失败") : "执行失败"}</span>
              <small>{item.after?.reason || item.steps.find((step) => step.status === "failed")?.reason || item.before.reason}</small>
            </div>)}
          </>}
        </aside>
      </div>
    </main>
  );
}
