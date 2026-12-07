import type { ReactNode } from "react"
import { Body, Container, Head, Html, Link, Preview, Section, Text } from "react-email"
import { emailCardShadow, emailColors, emailFonts } from "./theme"

const responsiveStyles = `
@media (max-width: 600px) {
  .scout-card-padding { padding-left: 24px !important; padding-right: 24px !important; }
  .scout-headline { font-size: 36px !important; letter-spacing: -1px !important; }
}
`

type EmailLayoutProps = {
  preview: string
  footerNote: string
  footerLink?: { label: string; href: string }
  children: ReactNode
}

export function EmailLayout({ preview, footerNote, footerLink, children }: EmailLayoutProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <style>{responsiveStyles}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={cardShadowStyle}>
            <Section style={cardStyle}>
              <Section className="scout-card-padding" style={headerStyle}>
                <EmailWordmark />
              </Section>
              <Section className="scout-card-padding" style={contentStyle}>
                {children}
              </Section>
              <Section className="scout-card-padding" style={footerStyle}>
                <Text style={footerTaglineStyle}>
                  Scout is a persistent career agent that works on your job search with you.
                </Text>
                <Text style={footerNoteStyle}>{footerNote}</Text>
                {footerLink ? (
                  <Text style={footerNoteStyle}>
                    <Link href={footerLink.href} style={footerLinkStyle}>
                      {footerLink.label}
                    </Link>
                  </Text>
                ) : null}
              </Section>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

function EmailWordmark() {
  return (
    <Text style={wordmarkStyle}>
      Scout<span style={{ color: emailColors.accent }}>.</span>
    </Text>
  )
}

const bodyStyle = {
  backgroundColor: emailColors.canvas,
  color: emailColors.ink,
  fontFamily: emailFonts.sans,
  fontSize: "14px",
  lineHeight: 1.5,
  margin: 0,
  padding: 0,
}

const containerStyle = {
  maxWidth: "640px",
  margin: "0 auto",
  padding: "64px 16px 24px",
}

const cardShadowStyle = {
  borderRadius: "8px",
  boxShadow: emailCardShadow,
}

const cardStyle = {
  backgroundColor: emailColors.card,
  border: `1px solid ${emailColors.border}`,
  borderRadius: "8px",
}

const headerStyle = {
  padding: "48px 40px 0",
}

const contentStyle = {
  padding: "40px 40px 56px",
}

const wordmarkStyle = {
  margin: 0,
  color: emailColors.ink,
  fontFamily: emailFonts.sans,
  fontSize: "22px",
  fontWeight: 600,
  letterSpacing: "-0.5px",
  lineHeight: 1,
}

const footerStyle = {
  padding: "8px 40px 56px",
}

const footerTaglineStyle = {
  margin: 0,
  maxWidth: "320px",
  color: emailColors.muted,
  fontFamily: emailFonts.sans,
  fontSize: "13px",
  fontWeight: 300,
  letterSpacing: "-0.039px",
  lineHeight: 1.5,
}

const footerNoteStyle = {
  margin: "24px 0 0",
  maxWidth: "360px",
  color: emailColors.body,
  fontFamily: emailFonts.sans,
  fontSize: "11px",
  fontWeight: 300,
  letterSpacing: "-0.033px",
  lineHeight: 1.5,
}

const footerLinkStyle = {
  color: emailColors.body,
  textDecoration: "underline",
}
