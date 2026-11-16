"use client";

import React, { useState, useEffect } from "react";
import Papa from "papaparse";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { useToast } from "@repo/ui/hooks/use-toast";
import { apiFetch } from "../../../../../lib/api";
import {
  getImportJobStatus,
  revalidateContacts,
} from "../../../../../lib/actions/contacts";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "../../../../../components/ui/PageHeader";

type Step = "UPLOAD" | "MAPPING" | "PROGRESS" | "SUMMARY";

export default function ImportContactsPage() {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("UPLOAD");
  const [file, setFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [isUploading, setIsUploading] = useState(false);

  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<{
    status: string;
    processed: number;
    totalRows: number;
    valid: number;
    invalid: number;
    errors: Array<{ row: number; error: string }>;
  } | null>(null);

  const contactFields = [
    { value: "firstName", label: "First Name" },
    { value: "lastName", label: "Last Name" },
    { value: "email", label: "Email Address *" },
    { value: "phone", label: "Phone Number" },
    { value: "company", label: "Company" },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      Papa.parse(selectedFile, {
        header: true,
        preview: 1,
        complete: (results) => {
          if (results.meta.fields) {
            setCsvHeaders(results.meta.fields);

            const initialMap: Record<string, string> = {};
            results.meta.fields.forEach((header) => {
              const lower = header.toLowerCase();
              if (lower.includes("email")) initialMap[header] = "email";
              else if (lower.includes("first") && lower.includes("name"))
                initialMap[header] = "firstName";
              else if (lower.includes("last") && lower.includes("name"))
                initialMap[header] = "lastName";
              else if (lower.includes("phone")) initialMap[header] = "phone";
              else if (lower.includes("company"))
                initialMap[header] = "company";
              else initialMap[header] = "";
            });
            setMappings(initialMap);
          }
        },
      });
    }
  };

  const handleStartMapping = () => {
    if (file && csvHeaders.length > 0) {
      setStep("MAPPING");
    }
  };

  const handleStartImport = async () => {
    if (!file) return;

    if (!Object.values(mappings).includes("email")) {
      toast({
        title: "Email column required",
        description: "You must map at least one CSV column to Email Address.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    const finalMappings: Record<string, string> = {};
    for (const [k, v] of Object.entries(mappings)) {
      if (v) finalMappings[k] = v;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mappings", JSON.stringify(finalMappings));

    try {
      const res = await apiFetch("/contacts/import", {
        method: "POST",
        body: formData,
      });

      setIsUploading(false);

      if (res.jobId) {
        setJobId(res.jobId);
        setStep("PROGRESS");
      } else {
        toast({
          title: "Import failed",
          description: res.message || "Failed to start import",
          variant: "destructive",
        });
      }
    } catch (error: unknown) {
      setIsUploading(false);
      toast({
        title: "Import failed",
        description:
          error instanceof Error ? error.message : "Failed to start import",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (step === "PROGRESS" && jobId) {
      interval = setInterval(async () => {
        const res = await getImportJobStatus(jobId);
        if (res.success && res.data) {
          setJobStatus(res.data);

          if (res.data.status === "COMPLETED" || res.data.status === "FAILED") {
            setStep("SUMMARY");
            clearInterval(interval);
            void revalidateContacts();
          }
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, jobId]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        backHref="/audience/contacts"
        backLabel="Back to Contacts"
        title="Import Contacts"
        description="Upload a CSV file and map columns to bulk import contacts."
      />

      {step === "UPLOAD" && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>1. Upload CSV File</CardTitle>
            <CardDescription>
              Select a CSV file containing subscriber rows and column headers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid w-full max-w-sm items-center gap-2">
              <Label htmlFor="csv">CSV File</Label>
              <Input
                id="csv"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
              />
            </div>
          </CardContent>
          <CardFooter className="border-t pt-4">
            <Button disabled={!file} onClick={handleStartMapping}>
              Continue to Mapping
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === "MAPPING" && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>2. Map CSV Columns</CardTitle>
            <CardDescription>
              Match each CSV header to its corresponding contact field.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>CSV Column</TableHead>
                    <TableHead>Contact Field</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {csvHeaders.map((header) => {
                    const customKey = `customFields.${header.trim().replace(/\s+/g, "_")}`;
                    const currentVal = mappings[header] || "__skip__";
                    return (
                      <TableRow key={header}>
                        <TableCell className="font-medium text-foreground">
                          {header}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={currentVal}
                            onValueChange={(val) =>
                              setMappings({
                                ...mappings,
                                [header]: val === "__skip__" ? "" : val,
                              })
                            }
                          >
                            <SelectTrigger className="w-full max-w-xs">
                              <SelectValue placeholder="-- Skip Column --" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__skip__">
                                -- Skip Column --
                              </SelectItem>
                              {contactFields.map((field) => (
                                <SelectItem
                                  key={field.value}
                                  value={field.value}
                                >
                                  {field.label}
                                </SelectItem>
                              ))}
                              <SelectItem value={customKey}>
                                Custom Field ({header.trim().replace(/\s+/g, "_")}
                                )
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t pt-4">
            <Button variant="outline" onClick={() => setStep("UPLOAD")}>
              Back
            </Button>
            <Button onClick={handleStartImport} disabled={isUploading}>
              {isUploading ? "Starting Import..." : "Start Import"}
            </Button>
          </CardFooter>
        </Card>
      )}

      {step === "PROGRESS" && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>3. Importing Contacts</CardTitle>
            <CardDescription>
              Please wait while the worker processes your CSV rows.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4 py-8">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <div className="text-center space-y-1">
              <p className="text-[15px] font-semibold text-foreground">
                {jobStatus?.status || "PENDING"}
              </p>
              <p className="text-sm text-muted-foreground tabular-nums">
                Processed {(jobStatus?.processed || 0).toLocaleString()} rows
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "SUMMARY" && jobStatus && (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>4. Import Summary</CardTitle>
            <CardDescription>Your CSV import has completed.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-muted/35 p-4 text-center">
                <p className="text-sm font-medium text-muted-foreground">
                  Total Rows
                </p>
                <p className="mt-1 font-heading text-2xl font-semibold text-foreground tabular-nums">
                  {jobStatus.totalRows.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-success/20 bg-success-subtle p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 text-success-text">
                  <CheckCircle2 className="h-4 w-4" />
                  <p className="text-sm font-medium">Successfully Imported</p>
                </div>
                <p className="mt-1 font-heading text-2xl font-semibold text-success-text tabular-nums">
                  {jobStatus.valid.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-destructive/20 bg-destructive-subtle p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 text-destructive-text">
                  <XCircle className="h-4 w-4" />
                  <p className="text-sm font-medium">Failed / Invalid</p>
                </div>
                <p className="mt-1 font-heading text-2xl font-semibold text-destructive-text tabular-nums">
                  {jobStatus.invalid.toLocaleString()}
                </p>
              </div>
            </div>

            {jobStatus.errors && jobStatus.errors.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold text-foreground">
                  Row Errors ({jobStatus.errors.length})
                </h3>
                <div className="max-h-60 overflow-y-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="w-[100px]">Row</TableHead>
                        <TableHead>Error</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {jobStatus.errors.map(
                        (err: { row: number; error: string }, i: number) => (
                          <TableRow key={i}>
                            <TableCell className="tabular-nums">
                              {err.row}
                            </TableCell>
                            <TableCell className="text-destructive-text">
                              {err.error}
                            </TableCell>
                          </TableRow>
                        ),
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="border-t pt-4">
            <Button asChild>
              <Link href="/audience/contacts">View Contacts</Link>
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
