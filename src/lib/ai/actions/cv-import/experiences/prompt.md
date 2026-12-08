## Section: work experience

Return `experiences`: every job in the CV, most recent first. A job is paid or unpaid work for an organization or a client: employment, internships, apprenticeships, freelance missions, and volunteering. Education, projects without an employer, and certifications are not jobs.

For each job return `title`, `organization`, `location`, `employmentType`, `startMonth`, `endMonth`, `current`, and `summary`.

- **title**: the job title as written, presentation fixed only. Never translate, expand, or make it more senior. Null when only an activity is written.
- **organization**: the employer or client as written, including legal suffixes when written. A team or department is not an organization. Null when not written.
- **location**: the place of work as written ("Lyon", "Remote", "Berlin, Germany"). Null when not written for this job.
- **employmentType**: one of {{employmentTypes}}, only when the CV states the contract type for this job ("CDI", "CDD", "internship", "freelance", "alternance"). Otherwise null.
- **startMonth** and **endMonth**: see the date rules. When a job lists only years, both are null.
- **current**: true only when the job is written as ongoing ("Present", "depuis", "seit", "to date"); false when an end is written; otherwise null.
- **summary**: the job's description and bullet points as written, in the CV's language. Keep every bullet the job seeker wrote, one per line starting with "- ", and keep every figure exactly as written. Do not add, merge, or reword achievements. Null when the job has no description.

When the same organization lists several titles with separate dates, return one job per title. Never merge two jobs, and never split one.
