import { Form, ActionPanel, Action, showToast, Toast, showInFinder } from "@raycast/api";
import { useState, useEffect } from "react"; // 必须引入 useEffect
import fs from "fs";
import os from "os";
import path from "path";

const LOG_FILE_PATH = path.join(os.homedir(), "Documents/ti_logs.json");
const WORK_TYPE_FILE_PATH = "/Users/lennon/Projects/Time_Integrator/data/work_types.json";

interface LogEntry {
  name: string;
  workType: string;
  tags: Array<string>;
  duration: number;
  isDeep: boolean;
  timestamp: string;
}

export default function Command() {
  const [duration, setDuration] = useState<string>("50");
  const [name, setName] = useState<string>("");
  const [workType, setWorkType] = useState<string>("");
  const [isRangeMode, setIsRangeMode] = useState<boolean>(false);
  
  // 1. 修正：创建一个状态来存放下拉列表的数据
  const [workTypesList, setWorkTypesList] = useState<Array<string>>([]);

  // 2. 修正：使用 useEffect 在组件加载时读取一次文件
  useEffect(() => {
    try {
      if (fs.existsSync(WORK_TYPE_FILE_PATH)) {
        const rawData = fs.readFileSync(WORK_TYPE_FILE_PATH, "utf-8");
        const parsed = JSON.parse(rawData);
        setWorkTypesList(parsed);
      }
    } catch (e) {
      showToast({ style: Toast.Style.Failure, title: "读取配置失败" });
    }
  }, []);

  async function handleSubmit(values: { name: string; tag: string; duration: string; workType: string,startH: string,startM: string,endH: string,endM: string}) {
    const mins = parseInt(values.duration);
    const isDeepWork = mins >= 30;

    const newEntry: LogEntry = {
      name: values.name,
      workType: values.workType,
      tags: [values.tag], // 修正：Dropdown 的 id 是 "tag"，所以取 values.tag
      duration: mins,
      isDeep: isDeepWork,
      timestamp: new Date().toISOString(),
    };

    if (isRangeMode) {
      // 逻辑：计算区间 (结束 - 开始)
      const start = parseInt(values.startH || 0) * 60 + parseInt(values.startM || 0);
      const end = parseInt(values.endH || 0) * 60 + parseInt(values.endM || 0);
      finalDuration = end - start;

      if (finalDuration <= 0) {
        return showToast({ style: Toast.Style.Failure, title: "时间穿越了？", message: "结束时间必须晚于开始时间" });
      }
    } else {
      finalDuration = parseInt(values.duration || 0);
    }

    try {
      let logs: LogEntry[] = [];
      if (fs.existsSync(LOG_FILE_PATH)) {
        const content = fs.readFileSync(LOG_FILE_PATH, "utf-8");
        logs = JSON.parse(content);
      }
      logs.push(newEntry);
      fs.writeFileSync(LOG_FILE_PATH, JSON.stringify(logs, null, 2));

      await showToast({
        style: isDeepWork ? Toast.Style.Success : Toast.Style.Highlight,
        title: isDeepWork ? "✅ 深度工作已记录" : "🟡 浅薄记录已存",
      });

      // 3. 成功后直接清空，不需要 is_error 这种变量
      setName("");
      setWorkType("");
      setDuration("50");

    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "写入失败", message: String(error) });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="提交审计" onSubmit={handleSubmit} />
          <Action title="打开日志文件夹" onAction={() => showInFinder(LOG_FILE_PATH)} />
        </ActionPanel>
      }
    >
      <Form.Description text="记录你刚才的认知产出" />
      <Form.TextField id="name" value={name} onChange={setName} title="行动名称" />
      
      {/* 4. 修正：动态渲染列表 */}
      <Form.Dropdown id="tag" title="任务标签">
        {workTypesList.map((item) => (
          <Form.Dropdown.Item key={item} value={item} title={item} />
        ))}
      </Form.Dropdown>

      <Form.TextField id="workType" title="工作类型" value={workType} onChange={setWorkType} />
      <Form.Checkbox
        id="isRange"
        label="使用具体时间区间"
        value={isRangeMode}
        onChange={setIsRangeMode}
      />

      <Form.Separator />

      {/* 4. 条件渲染：像 Python 的 if-else 一样 */}
      {isRangeMode ? (
        // 区间模式：显示四个格子
        <>
          <Form.Description text="请输入开始和结束时间 (24小时制)" />
          <Form.TextField id="startH" title="开始" placeholder="时 (14)" />
          <Form.TextField id="startM" title="" placeholder="分 (30)" />
          <Form.TextField id="endH" title="结束" placeholder="时 (15)" />
          <Form.TextField id="endM" title="" placeholder="分 (20)" />
        </>
      ) : (
        // 默认模式：只显示时长
        <Form.TextField id="duration" title="持续分钟" defaultValue="50" placeholder="分钟" />
      )}
      
      <Form.Separator />
    </Form>
  );
}