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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { apiFetch } from "../../../../../lib/api";
import {
  getImportJobStatus,
  revalidateContacts,
} from "../../../../../lib/actions/contacts";
import { ArrowLeft, CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";

type Step = "UPLOAD" | "MAPPING" | "PROGRESS" | "SUMMARY";

export default function ImportContactsPage() {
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

      // Parse just the header
      Papa.parse(selectedFile, {
        header: true,
        preview: 1,
        complete: (results) => {
          if (results.meta.fields) {
            setCsvHeaders(results.meta.fields);

            // Auto-map where possible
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
              else initialMap[header] = ""; // skip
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

    // Validate mapping has email
    if (!Object.values(mappings).includes("email")) {
      alert("You must map at least one column to Email Address.");
      return;
    }

    setIsUploading(true);

    // Clean mappings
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
        alert(res.message || "Failed to start import");
      }
    } catch (error: any) {
      setIsUploading(false);
      alert(error.message || "Failed to start import");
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
            // Bust the contacts list cache so new data appears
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
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/audience/contacts">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Import Contacts</h1>
          <p className="text-muted-foreground">
            Upload a CSV file to add multiple contacts at once.
          </p>
        </div>
      </div>

      <div className="max-w-3xl">
        {step === "UPLOAD" && (
          <Card>
            <CardHeader>
              <CardTitle>1. Upload CSV</CardTitle>
              <CardDescription>
                Select a CSV file containing your contacts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="csv">CSV File</Label>
                <Input
                  id="csv"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button disabled={!file} onClick={handleStartMapping}>
                Continue to Mapping
              </Button>
            </CardFooter>
          </Card>
        )}

        {step === "MAPPING" && (
          <Card>
            <CardHeader>
              <CardTitle>2. Map Columns</CardTitle>
              <CardDescription>
                Match your CSV headers to the correct contact fields.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>CSV Column</TableHead>
                    <TableHead>Contact Field</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {csvHeaders.map((header) => (
                    <TableRow key={header}>
                      <TableCell className="font-medium">{header}</TableCell>
                      <TableCell>
                        <select
                          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                          value={mappings[header] || ""}
                          onChange={(e) =>
                            setMappings({
                              ...mappings,
                              [header]: e.target.value,
                            })
                          }
                        >
                          <option value="">-- Skip Column --</option>
                          {contactFields.map((field) => (
                            <option key={field.value} value={field.value}>
                              {field.label}
                            </option>
                          ))}
                          <option value={`customFields.${header.trim().replace(/\s+/g, "_")}`}>
                            Custom Field ({header.trim().replace(/\s+/g, "_")})
                          </option>
                        </select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between">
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
            <CardHeader>
              <CardTitle>3. Importing Contacts</CardTitle>
              <CardDescription>
                Please wait while we process your file.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 py-6 flex flex-col items-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <div className="text-center">
                <p className="font-medium text-lg">
                  {jobStatus?.status || "PENDING"}
                </p>
                <p className="text-muted-foreground text-base">
                  Processed {jobStatus?.processed || 0} rows
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {step === "SUMMARY" && jobStatus && (
          <Card>
            <CardHeader>
              <CardTitle>4. Import Summary</CardTitle>
              <CardDescription>Your CSV import has completed.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-lg border p-4 text-center">
                  <p className="text-base text-muted-foreground">Total Rows</p>
                  <p className="text-2xl font-bold">{jobStatus.totalRows}</p>
                </div>
                <div className="rounded-lg border p-4 text-center bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <p className="text-base text-muted-foreground text-green-600">
                      Successfully Imported
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                    {jobStatus.valid}
                  </p>
                </div>
                <div className="rounded-lg border p-4 text-center bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900">
                  <div className="flex items-center justify-center gap-2">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <p className="text-base text-muted-foreground text-red-600">
                      Failed / Invalid
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-red-700 dark:text-red-400">
                    {jobStatus.invalid}
                  </p>
                </div>
              </div>

              {jobStatus.errors && jobStatus.errors.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium mb-2">
                    Errors ({jobStatus.errors.length})
                  </h3>
                  <div className="max-h-60 overflow-y-auto rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[100px]">Row</TableHead>
                          <TableHead>Error</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {jobStatus.errors.map(
                          (err: { row: number; error: string }, i: number) => (
                            <TableRow key={i}>
                              <TableCell>{err.row}</TableCell>
                              <TableCell className="text-destructive">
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
            <CardFooter>
              <Button asChild>
                <Link href="/audience/contacts">View Contacts</Link>
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>
    </div>
  );
}
