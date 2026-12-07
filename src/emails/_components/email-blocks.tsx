import type { ReactNode } from "react"
import { Button, Column, Link, Row, Section, Text } from "react-email"
import { emailColors, emailFonts } from "./theme"

export function EmailHeadline({ children }: { children: ReactNode }) {
  return (
    <Text className="scout-headline" style={headlineStyle}>
      {children}
    </Text>
  )
}

export function EmailParagraph({ children }: { children: ReactNode }) {
  return <Text style={paragraphStyle}>{children}</Text>
}

export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={buttonSectionStyle}>
      <Button href={href} style={buttonStyle}>
        {children}
      </Button>
    </Section>
  )
}

export function EmailCode({ code, label }: { code: string; label: string }) {
  return (
    <Section style={codeSectionStyle}>
      <Text style={codeLabelStyle}>{label}</Text>
      <Text style={codeStyle}>{code}</Text>
    </Section>
  )
}

export type EmailDetail = { label: string; value: string }

export function EmailDetails({ details }: { details: EmailDetail[] }) {
  return (
    <Section style={detailsStyle}>
      {details.map(({ label, value }) => (
        <Section key={label} style={detailRowStyle}>
          <Row>
            <Column>
              <Text style={detailLabelStyle}>{label}</Text>
            </Column>
            <Column align="right">
              <Text style={detailValueStyle}>{value}</Text>
            </Column>
          </Row>
        </Section>
      ))}
    </Section>
  )
}

export type EmailStep = { title: string; description: string; linkLabel?: string; href?: string }

export function EmailSteps({ title, steps }: { title: string; steps: EmailStep[] }) {
  return (
    <Section style={stepsSectionStyle}>
      <Text style={sectionTitleStyle}>{title}</Text>
      {steps.map((step) => (
        <Section key={step.title} style={stepStyle}>
          <Text style={stepTitleStyle}>{step.title}</Text>
          <Text style={stepDescriptionStyle}>{step.description}</Text>
          {step.href && step.linkLabel ? (
            <Link href={step.href} style={stepLinkStyle}>
              {step.linkLabel}
            </Link>
          ) : null}
        </Section>
      ))}
    </Section>
  )
}

export function EmailNotice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section style={noticeStyle}>
      <Text style={noticeTitleStyle}>{title}</Text>
      <Text style={noticeBodyStyle}>{children}</Text>
    </Section>
  )
}

export function EmailQuote({ children }: { children: ReactNode }) {
  return (
    <Section style={quoteStyle}>
      <Text style={quoteTextStyle}>{children}</Text>
    </Section>
  )
}

const text = {
  margin: 0,
  fontFamily: emailFonts.sans,
  lineHeight: 1.5,
}

const headlineStyle = {
  ...text,
  maxWidth: "480px",
  color: emailColors.ink,
  fontSize: "48px",
  letterSpacing: "-1.44px",
  lineHeight: 1,
}

const paragraphStyle = {
  ...text,
  margin: "18px 0 0",
  maxWidth: "480px",
  color: emailColors.body,
  fontSize: "14px",
}

const buttonSectionStyle = {
  paddingTop: "40px",
}

const buttonStyle = {
  display: "inline-block",
  padding: "14px 20px",
  backgroundColor: emailColors.ink,
  color: emailColors.cream,
  fontFamily: emailFonts.sans,
  fontSize: "15px",
  fontWeight: 500,
  letterSpacing: "-0.075px",
  lineHeight: 1.5,
  textDecoration: "none",
}

const codeSectionStyle = {
  margin: "40px 0 0",
  textAlign: "center" as const,
}

const codeLabelStyle = {
  ...text,
  color: emailColors.muted,
  fontSize: "12px",
  letterSpacing: "0.4px",
  textTransform: "uppercase" as const,
}

const codeStyle = {
  ...text,
  margin: "12px 0 0",
  paddingLeft: "14px",
  color: emailColors.ink,
  fontFamily: emailFonts.code,
  fontSize: "44px",
  fontWeight: 500,
  fontVariantNumeric: "tabular-nums",
  letterSpacing: "14px",
  lineHeight: 1.1,
}

const detailsStyle = {
  marginTop: "24px",
}

const detailRowStyle = {
  padding: "6px 0",
}


const detailLabelStyle = {
  ...text,
  color: emailColors.body,
  fontSize: "14px",
}

const detailValueStyle = {
  ...text,
  color: emailColors.ink,
  fontSize: "14px",
  fontWeight: 500,
}

const stepsSectionStyle = {
  paddingTop: "64px",
}

const sectionTitleStyle = {
  ...text,
  color: emailColors.ink,
  fontSize: "32px",
  letterSpacing: "-0.6px",
  lineHeight: 1.2,
}

const stepStyle = {
  paddingTop: "32px",
}

const stepTitleStyle = {
  ...text,
  color: emailColors.ink,
  fontSize: "20px",
  fontWeight: 500,
  letterSpacing: "-0.2px",
  lineHeight: 1.2,
}

const stepDescriptionStyle = {
  ...text,
  margin: "12px 0",
  color: emailColors.body,
  fontSize: "14px",
}

const stepLinkStyle = {
  color: emailColors.ink,
  fontFamily: emailFonts.sans,
  fontSize: "15px",
  fontWeight: 500,
  letterSpacing: "-0.075px",
  lineHeight: 1.5,
  textDecoration: "none",
}

const noticeStyle = {
  paddingTop: "48px",
}

const noticeTitleStyle = {
  ...text,
  color: emailColors.ink,
  fontSize: "15px",
  fontWeight: 500,
  letterSpacing: "-0.075px",
}

const noticeBodyStyle = {
  ...text,
  margin: "2px 0 0",
  maxWidth: "480px",
  color: emailColors.body,
  fontSize: "14px",
}

const quoteStyle = {
  margin: "32px 0 0",
  paddingLeft: "20px",
}

const quoteTextStyle = {
  ...text,
  color: emailColors.ink,
  fontSize: "15px",
  whiteSpace: "pre-line" as const,
}
