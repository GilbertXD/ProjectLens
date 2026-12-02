import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { mockApi } from '@/pages/__tests__/apiFixture'
import { routes } from '@/routes/router'
import { fixtureIds } from '@/test/fixtures'

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.lang = 'en'
  delete document.documentElement.dataset.locale
  mockApi()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function openConsole(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<App router={router} />)
  return { user: userEvent.setup(), router }
}

describe('Chinese language switching', () => {
  it('switches between English and Chinese from the masthead and Settings, and persists the choice', async () => {
    const { user } = openConsole('/')

    expect(document.documentElement.lang).toBe('en')
    expect(screen.getByRole('heading', { name: 'Projects' })).toBeVisible()

    const switcher = screen.getByRole('group', { name: 'Language' })
    expect(within(switcher).getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(switcher).getByRole('button', { name: '中文' })).toHaveAttribute('aria-pressed', 'false')

    await user.click(within(switcher).getByRole('button', { name: '中文' }))

    expect(document.documentElement.lang).toBe('zh-CN')
    expect(document.documentElement.dataset.locale).toBe('zh-CN')
    expect(document.title).toBe('ProjectLens — 洞察代码之外。')
    expect(window.localStorage.getItem('projectlens.locale')).toBe('zh-CN')

    expect(screen.getByRole('heading', { name: '项目' })).toBeVisible()
    expect(screen.getByRole('button', { name: '创建项目' })).toBeVisible()

    const nav = within(screen.getByRole('navigation', { name: '全局导航' }))
    expect(nav.getByRole('link', { name: '项目' })).toBeVisible()
    expect(nav.getByRole('link', { name: '任务' })).toBeVisible()
    expect(nav.getByRole('link', { name: '设置' })).toBeVisible()

    await user.click(nav.getByRole('link', { name: '任务' }))
    expect(await screen.findByRole('heading', { name: '任务' })).toBeVisible()
    expect(screen.getByLabelText('任务状态')).toBeVisible()

    await user.click(nav.getByRole('link', { name: '设置' }))
    expect(await screen.findByRole('heading', { name: '设置' })).toBeVisible()

    const languageSelect = screen.getByRole('combobox', { name: '界面语言' })
    expect(languageSelect).toHaveValue('zh-CN')
    await user.selectOptions(languageSelect, 'en')

    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dataset.locale).toBe('en')
    expect(window.localStorage.getItem('projectlens.locale')).toBe('en')
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeVisible()
  })

  it('restores saved Chinese locale on mount and translates project workspace views', async () => {
    window.localStorage.setItem('projectlens.locale', 'zh-CN')
    const { user } = openConsole('/projects/' + fixtureIds.core)

    expect(document.documentElement.lang).toBe('zh-CN')
    expect(await screen.findByRole('heading', { name: '概览' })).toBeVisible()
    const projectNav = within(screen.getByRole('navigation', { name: '项目导航' }))
    expect(projectNav.getByRole('link', { name: '仓库' })).toBeVisible()
    expect(projectNav.getByRole('link', { name: '搜索' })).toBeVisible()
    expect(projectNav.getByRole('link', { name: '文档' })).toBeVisible()
    expect(projectNav.getByRole('link', { name: '动态' })).toBeVisible()

    await user.click(projectNav.getByRole('link', { name: '仓库' }))
    expect(await screen.findByRole('heading', { name: '仓库' })).toBeVisible()
    expect(screen.getByRole('button', { name: '关联仓库' })).toBeVisible()

    await user.click(projectNav.getByRole('link', { name: '搜索' }))
    expect(await screen.findByRole('heading', { name: '搜索' })).toBeVisible()
    expect(screen.getByLabelText('关键词')).toBeVisible()
    expect(screen.getByLabelText('搜索范围')).toBeVisible()

    await user.click(projectNav.getByRole('link', { name: '文档' }))
    expect(await screen.findByRole('heading', { name: '文档' })).toBeVisible()
    expect(screen.getByRole('button', { name: '新建文档' })).toBeVisible()

    await user.click(projectNav.getByRole('link', { name: '动态' }))
    expect(await screen.findByRole('heading', { name: '动态' })).toBeVisible()
  })
})
