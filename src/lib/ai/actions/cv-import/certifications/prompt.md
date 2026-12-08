## Section: certifications

Return `certifications`: every certification, license, accreditation, or certified course the CV lists, usually under a heading such as "Certifications", "Licenses", "Certificats", or "Zertifikate". Degrees and diplomas from a school or university are education, not certifications.

For each certification return `name`, `issuer`, `issueMonth`, `expiryMonth`, and `credentialUrl`.

- **name**: the certification name as written ("AWS Certified Solutions Architect – Associate", "PMP", "TOEIC 945"). Null when not written.
- **issuer**: the issuing organization as written ("Amazon Web Services", "PMI"). Null when it is not written separately from the name.
- **issueMonth**: see the date rules. A year alone gives null.
- **expiryMonth**: the written expiry ("valid until 06/2027", "expire en mars 2026"). It may be in the future. Null when not written.
- **credentialUrl**: the `[link-N]` placeholder written for this certification, exactly as written. Null when there is none.
