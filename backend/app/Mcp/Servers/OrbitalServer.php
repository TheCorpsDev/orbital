<?php

namespace App\Mcp\Servers;

use Laravel\Mcp\Server;
use App\Mcp\Tools\Search;
use App\Mcp\Tools\GetTask;
use App\Mcp\Tools\ListTasks;
use Laravel\Mcp\Server\Tool;
use App\Mcp\Tools\CreateTask;
use App\Mcp\Tools\DeleteTask;
use App\Mcp\Tools\GetProject;
use App\Mcp\Tools\ListBoards;
use App\Mcp\Tools\ListIssues;
use App\Mcp\Tools\UpdateTask;
use App\Mcp\Tools\ListProjects;
use App\Mcp\Tools\AddChecklistItem;
use App\Mcp\Tools\ListPullRequests;
use App\Mcp\Tools\ListWorkflowRuns;
use App\Mcp\Tools\DeleteChecklistItem;
use App\Mcp\Tools\UpdateChecklistItem;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Version;
use Laravel\Mcp\Server\Attributes\Instructions;

/**
 * Server MCP di Orbital: gli agenti leggono progetti, PR, Dependabot, Actions, issue e board, e (con il permesso
 * della chiave) gestiscono i task. Nessuna azione su GitHub.
 */
#[Name('Orbital')]
#[Version('1.0.0')]
#[Instructions('Orbital is a personal GitHub dashboard. Projects group one or more repositories; tasks live on Kanban boards of a project or of an area (a board without repositories, such as "Idee e attività" for tasks with no project). Start with list_projects or list_tasks, then use ids with the other tools. You can read pull requests, Dependabot updates, workflow runs and issues, but you cannot change anything on GitHub. Write task titles, descriptions and checklists in the user language (Italian by default). Creating or editing tasks is available only if the key allows it; ask the user before deleting.')]
class OrbitalServer extends Server
{
    /**
     * Strumenti: lettura per tutte le chiavi, gestione dei task solo con il permesso.
     *
     * @var array<int, class-string<Tool>>
     */
    protected array $tools = [
        ListProjects::class,
        GetProject::class,
        ListPullRequests::class,
        ListWorkflowRuns::class,
        ListIssues::class,
        ListTasks::class,
        GetTask::class,
        ListBoards::class,
        Search::class,
        CreateTask::class,
        UpdateTask::class,
        DeleteTask::class,
        AddChecklistItem::class,
        UpdateChecklistItem::class,
        DeleteChecklistItem::class,
    ];
}
