import { Form, ActionPanel, Action, showToast, Toast, showInFinder } from "@raycast/api";
import { useState } from "react";
import fs from "fs";
import os from "os";
import path from "path";

// 1. 设置你的数据存放路径（焊死它，良医最爱）
const LOG_FILE_PATH = path.join(os.homedir(), "Documents/ti_logs.json");
const WORK_TYPE_FILE_PATH = "/Users/lennon/Projects/Time_Integrator/data/work_types.json"

// 定义每一条记录的“数据类”结构
interface LogEntry {
  name: string;
  workType: string;
  tags: Array<string>;
  duration: number;
  isDeep: boolean;
  timestamp: string;
}

export default function Command() {
  // 这里的 useState 就像 Python 里的 self.variable，用来保存界面上的小状态
  const [duration, setDuration] = useState<string>("50"); 
  const [name,setName] = useState<string>();
  const [workType, setWorkType] = useState<string>();
  const workTypes = getWorkTypes()
  let is_error = false
  
  async function clearOutSpreadSheet(): Promise<void> {
    setDuration("50")
    setName("")
    setWorkType("")
  }

  // 当点击“提交”按钮时触发的函数
  async function handleSubmit(values: { name: string; tags: Array<string>; duration: string; workType: string }) {
    const mins = parseInt(values.duration);
    
    // 2. 核心硬核逻辑：小于 30 分钟不配叫深度工作
    const isDeepWork = mins >= 30;

    const newEntry: LogEntry = {
      name: values.name,
      workType: values.workType,
      tags: (values.tags || []).map(tag => tag),
      duration: mins,
      isDeep: isDeepWork,
      timestamp: new Date().toISOString(),
    };

    try {
      // 3. 简单的文件读写逻辑
      let logs: LogEntry[] = [];
      if (fs.existsSync(LOG_FILE_PATH)) {
        const content = fs.readFileSync(LOG_FILE_PATH, "utf-8");
        logs = JSON.parse(content);
      }

      logs.push(newEntry);
      fs.writeFileSync(LOG_FILE_PATH, JSON.stringify(logs, null, 2));

      // 4. 给用户一点反馈（Toast）
      await showToast({
        style: isDeepWork ? Toast.Style.Success : Toast.Style.Highlight,
        title: isDeepWork ? "✅ 深度工作已记录" : "🟡 浅薄记录已存",
        message: `时长: ${mins} 分钟`,
      });
      
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "写入失败", message: String(error) });
      is_error = true;
    }
    
    if (!is_error) {
      clearOutSpreadSheet()
    }


  }

  return (
    // 这里就是 React 的“模板”，看起来很像 HTML
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="提交审计" onSubmit={handleSubmit} />
          <Action title="打开日志文件夹" onAction={() => showInFinder(LOG_FILE_PATH)} />
        </ActionPanel>
      }
    >
      <Form.Description text="记录你刚才的认知产出" />
      
      <Form.TextField 
       id="name"
       value={name}
       onChange={setName}
       title="行动名称" 
       placeholder="写了什么代码？"
      />
      
      <Form.Dropdown id="tag" title="任务标签" defaultValue="desk">
        {workTypes.map(

        )}
      </Form.Dropdown>
      <Form.TextField
        id="workType" 
        title="工作类型" 
        value={workType}
        onChange={setWorkType}
        placeholder="深度的后端逻辑，还是浅薄的UI调试？" 
      />
      <Form.TextField
        id="duration"
        title="持续分钟"
        value={duration}
        onChange={setDuration}
        placeholder="默认从上次至今"
      />
    </Form>
  );
}

async function getWorkTypes(): Promise<Array<string>> {
  const rawData = fs.readFileSync(WORK_TYPE_FILE_PATH,"utf-8")
  const workTypes = await JSON.parse(rawData)
  return workTypes
}