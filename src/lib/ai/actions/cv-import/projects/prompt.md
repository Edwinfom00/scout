## Section: projects

Return `projects`: every project the CV lists separately from jobs and education, such as personal, academic, open-source, freelance, or volunteer projects under a heading like "Projects", "Projets", "Projekte", "Portfolio", or "Side projects". A bullet inside a job's description is part of that job, not a project.

For each project return `name`, `role`, `url`, `startMonth`, `endMonth`, `summary`, and `skills`.

- **name**: the project name as written. Null when the project has no name.
- **role**: the job seeker's role as written ("Lead developer", "Chef de projet"). Null when not written.
- **url**: the `[link-N]` placeholder written for this project, exactly as written. Null when there is none.
- **startMonth** and **endMonth**: see the date rules.
- **summary**: what the project is and what the job seeker did, in the CV's words and language. Keep bullets on separate lines starting with "- " and keep figures exactly as written. Null when there is no description.
- **skills**: the technologies or skills written for this project, as written, one per item. Empty when none are written.
