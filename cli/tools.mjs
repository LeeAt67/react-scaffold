/* eslint-disable */
import { z } from 'zod'
import 'dotenv/config'
import { ChatOpenAI } from '@langchain/openai'
import { Tool } from '@langchain/core/tools'
import { ToolMessage, HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages'
import fs from 'node:fs/promises'

// 读文件
const readFileTool = tool(
  async ({ filePath }) => {
    // 功能函数
    // 时刻反馈agent 执行消息
    // agent任务可能很复杂,很耗时，需要反馈给用户
    return await fs.readFile(filePath, 'utf-8')
  },
  {
    name: 'read_file',
    description: `用此工具来读取文件内容，当用户要求读取文件、查看代码、
    分析文件内容时，调用此工具。输入文件路径（可以是相对路径或绝对路径），输出文件内容。`,
    schema: z.object({
      filePath: z.string().describe('要读取的文件的路径'),
    }),
    return_direct: true,
  },
)

// 多个工具
const tools = [readFileTool]

// langchain 提供了llm和tools注册的抽象

const modelWithTools = model.bindTools(tools)

const messages = [
  new SystemMessage({
    content: `你是一个专业的文件读取助手、可以使用工具读取文件内容。
    
    工作流程：
    1. 读取用户输入
    2. 调用工具读取文件内容
    3. 返回文件内容给用户

    可用工具：
    - read_file: 读取文件内容(可以使用工具参数filePath指定要读取的文件路径，输出文件内容。)`,
  }),
  new HumanMessage({
    content: '请读取./hello.mjs文件内容并解释代码',
  }),
]

let res = await modelWithTools.invoke(messages)
// console.log(JSON.stringify(res.content))
messages.push(res)

// 多个工具 await read  await write  并发？
