import { useState } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { initialConfig, serviceURL, type Config, type Provider } from '../lib/tutor'

export const providers: Record<Provider, string> = {
  local: '本地讲解',
  gemini: 'Gemini',
  openai: 'OpenAI 兼容',
}
export function TutorSettings({
  current,
  save,
  back,
}: {
  current: Config
  save: (c: Config) => void
  back: () => void
}) {
  const [draft, set] = useState(current)
  const [error, report] = useState('')
  const [cleared, clear] = useState('')
  function submit() {
    const next = { ...draft, base: draft.base.trim(), key: draft.key.trim(), model: draft.model.trim() }
    if (next.provider === 'local') return save(initialConfig)
    if (!next.model || !next.key) return report('请填写模型名和密钥。')
    if (next.provider === 'gemini' && !/^[\w.-]+$/.test(next.model))
      return report('请填写模型 ID，不含 models/ 前缀。')
    try {
      serviceURL(next)
    } catch {
      return report('请输入有效的 HTTPS 基础地址，不要包含凭据、查询参数或片段。')
    }
    save(next)
  }
  function removeLegacy() {
    try {
      localStorage.removeItem('eta_ai_key')
      clear('已清除旧版密钥记录。')
    } catch {
      clear('此浏览器限制了存储操作。')
    }
  }
  return (
    <form
      className="tutor-settings"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      autoComplete="off"
    >
      <button type="button" className="text-link" onClick={back}>
        <ArrowLeft size={16} />
        返回对话
      </button>
      <h3>选择讲解方式</h3>
      <label>
        服务
        <select
          value={draft.provider}
          onChange={(e) => {
            set({ ...initialConfig, provider: e.target.value as Provider })
            report('')
          }}
        >
          {Object.entries(providers).map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {draft.provider === 'local' ? (
        <p>使用内置课程讲解和符号计算，不联网，也不需要密钥。切回本地模式将清除当前在线配置。</p>
      ) : (
        <>
          {draft.provider === 'openai' && (
            <label>
              HTTPS 基础地址
              <input
                type="url"
                value={draft.base}
                onChange={(e) => set({ ...draft, base: e.target.value, key: '' })}
                required
              />
              <small>自动追加 /chat/completions。更换地址需要重新输入密钥。</small>
            </label>
          )}
          <label>
            模型 ID
            <input
              autoComplete="off"
              value={draft.model}
              placeholder="填写服务商提供的模型名"
              required
              maxLength={100}
              onChange={(e) => set({ ...draft, model: e.target.value })}
            />
          </label>
          <label>
            API 密钥
            <input
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              value={draft.key}
              required
              onChange={(e) => set({ ...draft, key: e.target.value })}
            />
          </label>
          <p>
            仅使用可信服务和受限的个人密钥。在线发送时，浏览器会向{' '}
            {draft.provider === 'gemini' ? 'generativelanguage.googleapis.com' : draft.base}{' '}
            直送密钥、问题和最多 8 条近期在线消息，可能产生费用。服务需允许跨域请求。
          </p>
          <p>密钥只保留在当前页面内存中。刷新页面会清除它。切换配置会重置在线上下文。</p>
        </>
      )}
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      <button type="submit" className="btn primary">
        应用设置
      </button>
      {current.provider !== 'local' && (
        <button type="button" className="btn" onClick={() => save(initialConfig)}>
          断开在线服务并清除密钥
        </button>
      )}
      <details>
        <summary>曾使用过旧版？</summary>
        <p>新版不会读取旧版存储的密钥。可以在此删除当前站点内旧版留下的密钥记录。</p>
        <button type="button" onClick={removeLegacy} className="text-link">
          <Trash2 size={15} />
          清除旧版密钥
        </button>
        <span role="status">{cleared}</span>
      </details>
    </form>
  )
}
