<?php

namespace App\Support;

/**
 * Dimensioni di pagina usate nelle chiamate all'API GitHub e negli elenchi.
 */
final class Pagination
{
    /** Elementi per pagina nelle chiamate all'API GitHub (massimo consentito). */
    public const GITHUB_PER_PAGE = 100;

    /** Limite di sicurezza alle pagine scaricate in una singola sincronizzazione. */
    public const GITHUB_MAX_PAGES = 50;

    /** Esecuzioni Actions lette a ogni sincronizzazione di un repository. */
    public const int WORKFLOW_RUNS_PER_SYNC = 50;

    /** Esecuzioni conservate per repository (le più vecchie vengono eliminate). */
    public const int WORKFLOW_RUNS_KEPT = 200;

    /** Esecuzioni mostrate nella cronologia delle schede progetto. */
    public const int RUN_HISTORY = 12;

    /** Repository letti insieme per la cronologia: SQLite unisce al massimo 500 query. */
    public const int RUN_HISTORY_CHUNK = 200;

    /** Elementi massimi restituiti da un elenco (PR, esecuzioni, issue). */
    public const int LIST_MAX = 200;

    /** Elementi massimi in un'azione in blocco (merge, rebase, riesecuzioni). */
    public const int BULK_MAX = 50;

    /** Task per colonna caricati all'apertura della Kanban (e a ogni "Mostra altri"). */
    public const int BOARD_COLUMN_PAGE = 20;

    /** Task per stato nel riepilogo della Panoramica: più di quanti ne entrano nel widget più alto. */
    public const int TASK_SUMMARY_ROWS = 30;

    /** Task massimi caricabili in una colonna della Kanban. */
    public const int BOARD_COLUMN_MAX = 500;
}
