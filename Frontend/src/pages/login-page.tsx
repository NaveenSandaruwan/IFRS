import { Landmark } from "lucide-react"

import { Button } from "@/components/ui/button"

export function LoginPage() {
	return (
		<div className="grid h-svh grid-cols-1 overflow-hidden bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
			<div className="flex flex-col justify-between overflow-y-auto px-6 py-10 sm:px-12 lg:px-14">
				<div className="flex items-center gap-2 text-sm font-semibold">
					<span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
						<Landmark className="size-4" />
					</span>
					<span>Softlogic Life</span>
				</div>

				<div className="mx-auto flex w-full max-w-md flex-col gap-8">
					<div className="space-y-2">
						<p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
							IFRS 16 Lease Suite
						</p>
						<h1 className="text-3xl font-semibold tracking-tight">
							Sign in to manage leases
						</h1>
						<p className="text-sm text-muted-foreground">
							Securely access branch data, payment schedules, and reporting.
						</p>
					</div>

					<form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
						<div className="space-y-2">
							<label htmlFor="email" className="text-sm font-medium">
								Email
							</label>
							<input
								id="email"
								name="email"
								type="email"
								required
								placeholder="name@company.com"
								className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
							/>
						</div>
						<div className="space-y-2">
							<label htmlFor="password" className="text-sm font-medium">
								Password
							</label>
							<input
								id="password"
								name="password"
								type="password"
								required
								placeholder="Enter your password"
								className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
							/>
						</div>

						<div className="flex items-center justify-between text-sm">
							<span className="text-muted-foreground">
								Accounts are managed by administrators.
							</span>
							<Button variant="link" className="h-auto px-0">
								Forgot password?
							</Button>
						</div>

						<Button type="submit" size="lg" className="w-full">
							Log in
						</Button>
					</form>
				</div>

				<p className="text-xs text-muted-foreground">
					Need access? Contact your system administrator.
				</p>
			</div>

			<div className="hidden h-svh items-stretch justify-center overflow-hidden border-l bg-card lg:flex">
				<img
					src="/src/assets/pic.jpg"
					alt="Lease management overview"
					className="h-full w-full object-cover"
				/>
			</div>
		</div>
	)
}
