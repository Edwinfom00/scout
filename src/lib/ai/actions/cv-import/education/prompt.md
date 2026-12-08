## Section: education

Return `education`: every degree, diploma, school, or formal course of study in the CV, most recent first. Certifications, licenses, and short trainings that are listed as certifications are not education.

For each entry return `qualification`, `institution`, `fieldOfStudy`, `startYear`, and `endYear`.

- **qualification**: the degree or diploma as written ("MSc Supply Chain Management", "Licence professionnelle", "Baccalauréat scientifique", "Bachelor of Arts"). Null when not written.
- **institution**: the school, university, or organization as written. Null when not written.
- **fieldOfStudy**: the field, major, or specialization as written, only when it is written separately from the qualification or clearly named ("in Computer Science", "spécialité finance"). Null otherwise.
- **startYear** and **endYear**: four-digit years written for this entry. A single year is the end year, the year of graduation. Null when not written.

Never merge two entries, and never split one.
