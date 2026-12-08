"use client"

import ProjectListing from "@/components/ProjectListing"
import SkillsPanel from "@/components/SkillsPanel"
import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ContactData, ContactSchema } from "@/lib/Zod/Contact"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldContent,
} from "@/components/ui/field"

import {
  IconBrandJavascript,
  IconCopy,
  IconRefresh,
} from "@tabler/icons-react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { api } from "@/lib/eden"
import Link from "next/link"
import VideoQuickViewModal from "@/components/VideoQuickViewModal"
import type { VideoQuickViewItem } from "@/lib/video-embed"

const skillGroups = [
  {
    label: "prototyping",
    items: ["Onshape", "CAD", "FDM 3D printing"]

  },
  {
    label: "embedded",
    items: [
      "ESP32",
      "3D Printing",
      "Raspberry Pi",
      "A/V Equipment",
      "ESP-IDF",
      "C++", "GPIO", "PWM", "SPI", "I²C", "serial communication"
    ],
  },
  {
    label: "frontend",
    items: ["Next.js", "React", "Tailwind CSS", "shadcn/ui", "TypeScript", "JavaScript"],
  },
  {
    label: "backend",
    items: ["Elysia", "Node.js", "Bun", "Prisma", "C++", "Express.js", "better-auth"],
  },
  {
    label: "tools",
    items: [
      "Git",
      "Figma",
      "Postman",
      "VS Code",
      "Onshape",
      "Adobe Photoshop",
      "Lightroom",
      "Microsoft Excel"
    ],
  },


]

export default function Page() {
  const [showContact, setShowContact] = useState(false)
  const [projects, setProjects] = useState<
    { title: string; projectUrl: string; id: string; videos: VideoQuickViewItem[] }[]
  >([])
  const [isLoading, setIsLoading] = useState(false)
  const [quickVideoState, setQuickVideoState] = useState<{
    open: boolean
    title: string
    videos: VideoQuickViewItem[]
  }>({ open: false, title: "", videos: [] })

  useEffect(() => {
    async function fetchProjects() {
      setIsLoading(true)
      try {
        const { data, error } = await api.project.ShowCase.get()
        if (error || !data) {
          console.error("Failed to fetch projects:", error)
          toast.error("Failed to load projects. Please try again later.")
          return
        }

        setProjects(
          data.response.map(
            (project: {
              id: string
              title: string
              videos?: VideoQuickViewItem[]
            }) => ({
              title: project.title,
              projectUrl: `/project/${project.id}`,
              id: project.id,
              videos: project.videos ?? [],
            })
          )
        )
      } catch (error) {
        console.error("Failed to fetch projects:", error)
        toast.error("Failed to load projects. Please try again later.")
      } finally {
        setIsLoading(false)
      }
    }

    fetchProjects()
  }, [])

  return (
    <main className="flex min-h-screen flex-col backdrop-blur-[2px]">
      <ContactPopup show={showContact} SetShow={setShowContact} />
      <VideoQuickViewModal
        open={quickVideoState.open}
        onOpenChange={(open) => setQuickVideoState((prev) => ({ ...prev, open }))}
        videos={quickVideoState.videos}
        projectTitle={quickVideoState.title}
      />

      <section className="w-full min-h-svh flex justify-center items-center px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
        <div className="mx-auto flex w-full max-w-6xl">
          <div className="max-w-4xl space-y-5 sm:space-y-6">
            <div className="space-y-2">
              {/* Theme-aware primary text */}
              <p className="text-xs uppercase tracking-[0.22em] text-primary/80">
                About Me
              </p>

              {/* Theme-aware foreground and primary span */}
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Hi, I&apos;m Adeun <span className="text-primary">(AD)</span> 👋
              </h1>
            </div>

            {/* Theme-aware muted foreground */}
            <div className="max-w-3xl space-y-4 text-base leading-7 text-foreground/80 sm:text-[17px] sm:leading-8">
              <p>
                I enjoy building systems that sit between software, hardware, and practical
                problem-solving. A lot of what interests me involves taking something from an
                idea, through code and prototyping, into a system that actually works in the
                real world.
              </p>

              <p>
                My current work is focused heavily on embedded systems, robotics, and
                hardware-software integration. I work with technologies including Rust,
                ESP-IDF, ESP32, C++, TypeScript, React, sensors, motor control, serial
                communication, CAD, and 3D printing.
              </p>

              <p>
                One of my main projects is Pinora, a modular embedded hardware-control
                platform that connects ESP32 firmware with desktop software. I am also
                developing a newer version of my mechanical LiDAR system, combining distance
                sensing, motorized scanning, calibration, custom 3D-printed hardware, and
                desktop visualization.
              </p>

              <p>
                I learn best by building, testing, breaking things, debugging them, and
                improving the design. I care about making systems that are understandable,
                reliable, and thoughtfully put together.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                <Link href="https://drive.google.com/file/d/1xT9-1b2CizeNdhbkg59XFXZjSHCehPea/view?usp=sharing" target="_blank" rel="noreferrer">
                  Resume
                </Link>
              </Button>

              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                <Link
                  href="https://github.com/Adeun-Ilemobola"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub
                </Link>
              </Button>

              <Button
                size="lg"
                onClick={() => setShowContact(true)}
                className="w-full sm:w-auto"
              >
                Contact / Get in Touch
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full min-h-svh px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8 lg:pb-20">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6">
          <SkillsPanel groups={skillGroups} />

          <ProjectListing
            listing={[
              ...projects
            ]}
            isLoading={isLoading}
            onQuickViewVideo={(title, videos) =>
              setQuickVideoState({ open: true, title, videos })
            }
          />
        </div>
      </section>
    </main>
  )
}

type ContactPopupProps = {
  SetShow: React.Dispatch<React.SetStateAction<boolean>>
  show: boolean
}

function ContactPopup({ SetShow, show }: ContactPopupProps) {
  const [payload, setPayload] = useState<ContactData>({
    name: "",
    email: "",
    message: "",
    company: "",
  })
  const [payloadErrors, setPayloadErrors] = useState<
    Partial<Record<keyof ContactData, string>>
  >({})
  const [isSending, setIsSending] = useState(false)

  async function SendMsg() {
    setIsSending(true)
    const vaidation = ContactSchema.safeParse(payload)

    if (!vaidation.success) {
      console.error("Validation failed:", vaidation.error)
      const errors = vaidation.error.flatten().fieldErrors
      setPayloadErrors(
        Object.fromEntries(
          Object.entries(errors).map(([key, value]) => [key, value?.[0] || ""])
        )
      )
      setIsSending(false)
      return
    }

    try {
      const { data, error } = await api.contact.post(payload)
      if (error || !data || !data.success) {
        console.error("Failed to send message:", error)
        setIsSending(false)
        toast.error("Failed to send message. Please try again later.")
        return
      }

      toast.success("Message sent successfully!")
      setPayload({
        name: "",
        email: "",
        message: "",
        company: "",
      })
      setPayloadErrors({})
      setIsSending(false)
      SetShow(false)
    } catch (error) {
      console.error("Failed to send message:", error)
      setIsSending(false)
      toast.error("Failed to send message. Please try again later.")
    }
  }

  return (
    <Dialog
      open={show}
      onOpenChange={() => SetShow(false)}
      onOpenChangeComplete={(open) => {
        if (!open) {
          setPayload({
            name: "",
            email: "",
            message: "",
            company: "",
          })
          setPayloadErrors({})
          setIsSending(false)
        }
      }}
    >
      {/* Root Dialog component handles the frosted overlay now */}
      <DialogOverlay />

      <DialogContent
        className="
          overflow-hidden rounded-2xl
          sm:max-w-3xl
          sm:max-h-[75vh]
        "
      >
        {/* Subtle theme-aware inner sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/[0.05] to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(var(--primary),0.05),transparent_30%)]" />

        <div className="relative z-10 flex flex-col gap-5 p-4 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-wide text-foreground">
              Contact Me
            </h2>
            <p className="text-sm text-muted-foreground">
              Feel free to reach out for collaborations or just a friendly hello.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="name" className="text-foreground/90">
                  Name
                </FieldLabel>
                {/* Notice how clean this is now! The root component does the glass styling. */}
                <Input
                  id="name"
                  type="text"
                  placeholder="Max Leiter"
                  value={payload.name ?? ""}
                  onChange={(e) =>
                    setPayload((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                <FieldError>{payloadErrors.name}</FieldError>
              </Field>

              <Field>
                <FieldLabel htmlFor="email" className="text-foreground/90">
                  Email
                </FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="max.leiter@example.com"
                  value={payload.email ?? ""}
                  onChange={(e) =>
                    setPayload((prev) => ({ ...prev, email: e.target.value }))
                  }
                />
                <FieldError>{payloadErrors.email}</FieldError>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="company" className="text-foreground/90">
                  Company (optional)
                </FieldLabel>
                <Input
                  id="company"
                  type="text"
                  placeholder="Acme Corp"
                  value={payload.company ?? ""}
                  onChange={(e) =>
                    setPayload((prev) => ({ ...prev, company: e.target.value }))
                  }
                />
                <FieldError>{payloadErrors.company}</FieldError>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="message" className="text-foreground/90">
                Message
              </FieldLabel>

              <FieldContent>
                {/* Editor Metaphor updated with theme tokens */}
                <InputGroup
                  className="
                    overflow-hidden
                    border-border/30
                    bg-muted/10
                    shadow-lg
                  "
                >
                  <InputGroupAddon
                    align="block-start"
                    className="
                      border-b border-border/20
                      bg-muted/5
                    "
                  >
                    <InputGroupText
                      className="
                        border-0 bg-transparent
                        font-mono font-medium text-foreground/80
                      "
                    >
                      <IconBrandJavascript className="text-primary mr-1" size={16} />
                      script.js
                    </InputGroupText>

                    <InputGroupButton
                      onClick={() =>
                        setPayload((prev) => ({ ...prev, message: "" }))
                      }
                      className="ml-auto text-muted-foreground hover:text-foreground"
                      size="icon-xs"
                    >
                      <IconRefresh size={14} />
                    </InputGroupButton>

                    <InputGroupButton
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      title="Copy message"
                      aria-label="Copy message"
                      onClick={async () => {
                        const text = payload.message ?? "";
                        if (!text.trim()) {
                          toast.error("Nothing to copy yet.");
                          return;
                        }
                        try {
                          await navigator.clipboard.writeText(text);
                          toast.success("Message copied to clipboard.");
                        } catch {
                          toast.error("Failed to copy message.");
                        }
                      }}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <IconCopy size={14} />
                    </InputGroupButton>
                  </InputGroupAddon>

                  <InputGroupTextarea
                    id="message"
                    placeholder="// Tell me about your project, idea, or collaboration request..."
                    className="
                      min-h-[180px] sm:min-h-[220px]
                      border-0 bg-transparent
                      px-4 py-4
                      font-mono text-[14px] leading-7 text-foreground/90
                      placeholder:text-muted-foreground/50
                    "
                    value={payload.message ?? ""}
                    onChange={(e) =>
                      setPayload((prev) => ({ ...prev, message: e.target.value }))
                    }
                  />

                  <InputGroupAddon
                    align="block-end"
                    className="
                      border-t border-border/20
                      bg-muted/5
                    "
                  >
                    <InputGroupText
                      className="
                        border-0 bg-transparent
                        font-mono text-xs text-muted-foreground/70
                      "
                    >
                      Line {(payload.message ?? "").split('\n').length}, Column {(payload.message ?? "").length}
                    </InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </FieldContent>

              <FieldError>{payloadErrors.message}</FieldError>
            </Field>

            <div className="flex justify-end gap-3 mt-2">
              <Button
                variant="destructive"
                onClick={() => {
                  SetShow(false);
                  setPayload({
                    name: "",
                    email: "",
                    message: "",
                    company: "",
                  });
                  setPayloadErrors({});
                  setIsSending(false);
                }}
              >
                Cancel
              </Button>

              <Button
                onClick={SendMsg}
                disabled={isSending}
                className="min-w-[120px]"
              >
                {isSending ? "Sending..." : "Send Message"}
              </Button>
            </div>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}