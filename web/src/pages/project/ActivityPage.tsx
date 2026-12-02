import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiContent } from '@/api/ApiFeedback'
import { RepositorySyncAction } from '@/api/RepositorySyncAction'
import { useActivity, useCommits, useDiscussion, usePullCommits, useRepositories } from '@/api/queries'
import { RefSelector } from '@/components/code/RefSelector'
import { DataTable } from '@/components/shared/DataTable'
import { SafeMarkdown } from '@/components/shared/SafeMarkdown'
import { PageHeading, SectionRule } from '@/components/shared/SectionRule'
import { repositoryPath, shortSha } from '@/components/shared/format'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useI18n } from '@/i18n/I18nProvider'
import type { Repository } from '@/types/domain'
import { useProject } from './workspace'

type ActivityView = 'commits' | 'issue' | 'pull'
type DiscussionKind = Exclude<ActivityView, 'commits'>
interface DiscussionTarget { repoId: string; number: number }
const listLimit = 20
const detailLimit = 20

function commitUrl(projectId: string, repoId: string, sha: string) {
  return repositoryPath(projectId, repoId) + '/commits?sha=' + encodeURIComponent(sha)
}

function CommitActivity({ repo }: { repo: Repository }) {
  const { messages, formatDate } = useI18n()
  const t = messages.activityPage
  const [ref, setRef] = useState('')
  const [offset, setOffset] = useState(0)
  const query = useCommits(repo.project_id, repo.id, { ref, limit: detailLimit, offset })
  const history = query.data

  return <>
    <div className="list-toolbar">
      <RefSelector projectId={repo.project_id} repoId={repo.id} value={ref}
        onSelect={(next) => { setRef(next?.ref ?? ''); setOffset(0) }} />
    </div>
    <ApiContent query={query} loading={t.loadingCommits}>
      <DataTable label={t.views.commits} columns={t.commitsColumns}
        empty={t.commitsEmpty}
        rows={(history?.items ?? []).map((commit) => ({ key: commit.hash, cells: [
          <div className="stacked-cell">
            <Link className="text-link" to={commitUrl(repo.project_id, repo.id, commit.hash)}>{commit.subject}</Link>
            <code>{shortSha(commit.hash)}</code>
          </div>, repo.name, commit.author_name, formatDate(commit.committed_at),
        ] }))} />
      {history && <Pagination limit={detailLimit} offset={offset} total={history.total} onOffsetChange={setOffset} />}
    </ApiContent>
  </>
}

function PullCommits({ projectId, repoId, number }: DiscussionTarget & { projectId: string }) {
  const { messages } = useI18n()
  const t = messages.activityPage
  const [offset, setOffset] = useState(0)
  const query = usePullCommits(projectId, repoId, number, { limit: detailLimit, offset })
  const page = query.data

  return <SectionRule title={t.pullCommitsTitle}>
    <ApiContent query={query} loading={t.loadingPullCommits}>
      {page && <>
        {page.items.length ? <ul className="result-list">{page.items.map((commit, index) => {
          const sha = commit.sha || commit.commit_id
          return <li key={sha ?? commit.id ?? index}>
            {sha ? <Link className="text-link" to={commitUrl(projectId, repoId, sha)}>
              <code>{shortSha(sha)}</code> {commit.title}
            </Link> : commit.title || t.commitShaUnavailable}
          </li>
        })}</ul> : <p className="rule-message">{t.noPullCommits}</p>}
        <Pagination limit={page.limit} offset={page.offset} itemCount={page.items.length}
          hasMore={page.items.length === page.limit} onOffsetChange={setOffset} />
      </>}
    </ApiContent>
  </SectionRule>
}

function Discussion({ projectId, kind, repoId, number, onClose }: DiscussionTarget & {
  projectId: string; kind: DiscussionKind; onClose: () => void
}) {
  const { messages, formatDate } = useI18n()
  const t = messages.activityPage
  const [offset, setOffset] = useState(0)
  const { detail, comments } = useDiscussion(projectId, repoId, kind, number, { limit: detailLimit, offset })
  const item = detail.data
  const page = comments.data

  return <SectionRule title={item?.title || (kind === 'issue' ? t.issueFallback : t.pullFallback)} actions={
    <Button variant="ghost" size="sm" onClick={onClose}>{messages.common.closeDetails}</Button>
  }>
    <ApiContent query={detail} loading={t.loadingDiscussion}>
      {item && <>
        <p className="metadata"><span>#{number}</span><span>{item.user?.login}</span><span>{formatDate(item.created_at)}</span></p>
        <SafeMarkdown content={item.body ?? ''} />
      </>}
    </ApiContent>
    <SectionRule title={t.commentsTitle}>
      <ApiContent query={comments} loading={t.loadingComments}>
        {page && <>
          {page.items.length ? <ul className="result-list">{page.items.map((comment, index) => <li key={comment.kind + '/' + (comment.id ?? index)}>
            <p className="metadata">
              <strong>{comment.user?.login}</strong><span>{formatDate(comment.created_at)}</span>
              {comment.path && <code>{comment.path}{comment.line != null ? ':' + comment.line : ''}</code>}
              {!comment.path && comment.line != null && <span>{t.lineNumber(comment.line)}</span>}
            </p>
            <SafeMarkdown content={comment.body ?? ''} />
          </li>)}</ul> : <p className="rule-message">{t.noComments}</p>}
          <Pagination limit={page.limit} offset={page.offset} itemCount={page.items.length}
            hasMore={page.items.length === page.limit} onOffsetChange={setOffset} />
        </>}
      </ApiContent>
    </SectionRule>
    {kind === 'pull' && <PullCommits projectId={projectId} repoId={repoId} number={number} />}
  </SectionRule>
}

function Discussions({ projectId, repoId, repositories, kind }: {
  projectId: string; repoId: string; repositories: Repository[]; kind: DiscussionKind
}) {
  const { messages, formatDate } = useI18n()
  const t = messages.activityPage
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<DiscussionTarget>()
  const query = useActivity(projectId, repoId, kind, { limit: listLimit, offset })
  const page = query.data

  return <div className={selected ? 'split-pane activity-pane' : undefined}>
    <div>
      <ApiContent query={query} loading={t.loadingDiscussions(kind)}>
        {page && <>
          <DataTable label={t.views[kind]} columns={t.discussionColumns}
            empty={offset ? t.discussionEmptyPaginated : t.discussionEmpty}
            rows={page.items.map((item) => {
              const { repository_id: repoId, number } = item
              const active = selected?.repoId === repoId && selected.number === number
              return { key: repoId + '/' + (number ?? item.id), cells: [
                number ? <button type="button" className="text-link" aria-pressed={active}
                  onClick={() => setSelected(active ? undefined : { repoId, number })}>
                  #{number} {item.title}
                </button> : item.title,
                repositories.find((repo) => repo.id === repoId)?.name ?? repoId,
                <StatusBadge status={item.state === 'open' ? 'Open' : item.state === 'closed' ? 'Closed' : item.state ?? messages.common.dash} />,
                formatDate(item.updated_at),
              ] }
            })} />
          <Pagination limit={page.limit} offset={page.offset} itemCount={page.items.length} hasMore={page.items.length === page.limit}
            onOffsetChange={(next) => { setOffset(next); setSelected(undefined) }} />
        </>}
      </ApiContent>
    </div>
    {selected && <Discussion key={selected.repoId + '/' + selected.number} projectId={projectId}
      kind={kind} {...selected} onClose={() => setSelected(undefined)} />}
  </div>
}

export function ActivityPage() {
  const project = useProject()
  const { messages } = useI18n()
  const t = messages.activityPage
  const [view, setView] = useState<ActivityView>('commits')
  const [repoId, setRepoId] = useState('')
  const repositoriesQuery = useRepositories(project.id, { limit: 100 }, true)
  const repositories = repositoriesQuery.data?.items ?? []
  const selectedRepo = repositories.find((repo) => repo.id === repoId)
    ?? (view === 'commits' ? repositories[0] : undefined)

  return <>
    <PageHeading title={t.title} description={t.description} />
    <div className="list-toolbar">
      <div className="subnav" role="group" aria-label={t.viewGroupAria}>
        {(Object.entries(t.views) as [ActivityView, string][]).map(([value, label]) => <button key={value} type="button"
          aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}
      </div>
      <div className="filters">
        <Select label={t.repositoryLabel} value={selectedRepo?.id ?? ''} onChange={(event) => setRepoId(event.target.value)}>
          {(view !== 'commits' || !repositories.length) && <option value="">{view === 'commits' ? t.selectRepository : t.allRepositories}</option>}
          {repositories.map((repo) => <option value={repo.id} key={repo.id}>{repo.name}</option>)}
        </Select>
        {selectedRepo?.source_type === 'github' && <RepositorySyncAction key={selectedRepo.id} repo={selectedRepo}
          kind="github_activity" label={t.syncGithubActivity} />}
      </div>
    </div>
    <ApiContent query={repositoriesQuery} loading={t.loadingRepositories}>{null}</ApiContent>
    {view === 'commits'
      ? selectedRepo ? <CommitActivity key={selectedRepo.id} repo={selectedRepo} />
        : repositoriesQuery.isSuccess && <p className="rule-message">{t.associatePrompt}</p>
      : <Discussions key={view + '/' + (selectedRepo?.id ?? '')} projectId={project.id} repoId={selectedRepo?.id ?? ''}
          repositories={repositories} kind={view} />}
  </>
}
