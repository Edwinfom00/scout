import type { BaseNoticeBlock } from "@/modules/onboarding/@types"
import { NoticeText } from "@/modules/onboarding/ui/components/notice-text"

type NoticeBlockProps = {
  block: BaseNoticeBlock
}

export function NoticeBlock({ block }: NoticeBlockProps) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p className="text-[15px] leading-7 text-muted-foreground">
          <NoticeText text={block.text} />
        </p>
      )
    case "list":
      return (
        <ul className="ml-4 flex list-disc flex-col gap-1.5 text-[15px] leading-7 text-muted-foreground marker:text-border">
          {block.items.map((item) => (
            <li key={item}>
              <NoticeText text={item} />
            </li>
          ))}
        </ul>
      )
    case "table":
      return (
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-muted/50">
              <tr>
                {block.header.map((cell) => (
                  <th key={cell} scope="col" className="px-3 py-2 font-medium text-foreground">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-t align-top">
                  {row.map((cell, index) => (
                    <td key={index} className="px-3 py-2 leading-5 text-muted-foreground">
                      <NoticeText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}
