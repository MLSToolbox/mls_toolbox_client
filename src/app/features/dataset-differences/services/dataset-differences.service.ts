import { Injectable } from "@angular/core";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { environment } from "@environment/index";
import { Observable, throwError } from "rxjs";
import { catchError, map, shareReplay } from "rxjs/operators";
import {
  DsdApiResponse,
  DsdComparison,
  DsdDictionary,
  DsdTaxonomy,
  DsdUploadResponse,
} from "../models/dataset-differences.models";

/**
 * HTTP client of the dsdifferences service, always through the gateway.
 */
@Injectable({
  providedIn: "root",
})
export class DatasetDifferencesService {
  private readonly baseURL = `${environment.apiUrl}/dsd`;

  /** 0 = network error; 502/503/504 = the gateway could not reach the service. */
  private static readonly UNAVAILABLE_STATUSES = [0, 502, 503, 504];

  /** The dictionary does not change while the page is open: ask for it once. */
  private dictionary$: Observable<DsdDictionary> | null = null;
  /** The taxonomy does not change while the page is open either. */
  private taxonomy$: Observable<DsdTaxonomy> | null = null;

  constructor(private http: HttpClient) {}

  health(): Observable<{ status: string; fork_version: string; llm: boolean }> {
    return this.http
      .get<DsdApiResponse<{ status: string; fork_version: string; llm: boolean }>>(`${this.baseURL}/health`)
      .pipe(map((response) => this.unwrap(response)));
  }

  /** Meaning of the header fields, statuses, columns and perspectives (cached). */
  getDictionary(): Observable<DsdDictionary> {
    if (!this.dictionary$) {
      this.dictionary$ = this.http
        .get<DsdApiResponse<DsdDictionary>>(`${this.baseURL}/dictionary`)
        .pipe(
          map((response) => this.unwrap(response)),
          catchError((error) => {
            // Forget the failed request so that the next call tries again.
            this.dictionary$ = null;
            return throwError(() => error);
          }),
          shareReplay(1),
        );
    }
    return this.dictionary$;
  }

  /** The taxonomy as the core gives it: version, about, dimensions and tree (cached). */
  getTaxonomy(): Observable<DsdTaxonomy> {
    if (!this.taxonomy$) {
      this.taxonomy$ = this.http
        .get<DsdApiResponse<DsdTaxonomy>>(`${this.baseURL}/taxonomy`)
        .pipe(
          map((response) => this.unwrap(response)),
          catchError((error) => {
            // Forget the failed request so that the next call tries again.
            this.taxonomy$ = null;
            return throwError(() => error);
          }),
          shareReplay(1),
        );
    }
    return this.taxonomy$;
  }

  /** Sends the two zips; the names are optional (default: the zip names). */
  upload(fileA: File, fileB: File, nameA?: string, nameB?: string): Observable<DsdUploadResponse> {
    const formData = new FormData();
    formData.append("file_a", fileA, fileA.name);
    formData.append("file_b", fileB, fileB.name);
    if (nameA && nameA.trim()) {
      formData.append("name_a", nameA.trim());
    }
    if (nameB && nameB.trim()) {
      formData.append("name_b", nameB.trim());
    }
    // No Content-Type header: the browser sets the multipart boundary.
    return this.http
      .post<DsdApiResponse<DsdUploadResponse>>(`${this.baseURL}/upload`, formData)
      .pipe(map((response) => this.unwrap(response)));
  }

  /** Runs the comparison of an uploaded session (it can take a few seconds). */
  compare(sessionId: string): Observable<DsdComparison> {
    return this.http
      .post<DsdApiResponse<DsdComparison>>(`${this.baseURL}/compare/${encodeURIComponent(sessionId)}`, null)
      .pipe(map((response) => this.unwrap(response)));
  }

  /** The differences as CSV. */
  downloadReport(sessionId: string): Observable<Blob> {
    return this.http.get(`${this.baseURL}/report/${encodeURIComponent(sessionId)}`, {
      responseType: "blob",
    });
  }

  /**
   * Name of the CSV, built here because the browser cannot read the
   * Content-Disposition header of the gateway (CORS). Same rule as the service:
   * `differences_<version_a>_vs_<version_b>.csv`, names sanitized.
   */
  buildReportFileName(versionA: string | null | undefined, versionB: string | null | undefined): string {
    const a = this.safeForFileName(versionA, "version_a");
    const b = this.safeForFileName(versionB, "version_b");
    return `differences_${a}_vs_${b}.csv`;
  }

  /** Readable English message for any error of these calls. */
  async toErrorMessage(error: unknown): Promise<string> {
    if (!(error instanceof HttpErrorResponse)) {
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return "Unexpected error.";
    }

    const serverMessage = await this.serverMessage(error.error);

    // The zips are too large: the limit can also be the one of a proxy, which answers without JSON.
    if (error.status === 413) {
      return serverMessage
        ? `The zip files are too large. ${serverMessage}`
        : "The zip files are too large.";
    }

    // No connection, the gateway cannot reach the service, or an answer that is not the JSON of the service (e.g. an
    // HTML error page): a friendly message for the user, the technical text only in the console.
    if (DatasetDifferencesService.UNAVAILABLE_STATUSES.includes(error.status) || !serverMessage) {
      console.error("Dataset differences service not available:", error.status, serverMessage || error.message);
      return this.unavailableMessage(error.status);
    }
    return serverMessage;
  }

  /** Status 0 means that there was no HTTP answer, so there is no code to show. */
  private unavailableMessage(status: number): string {
    const code = status ? ` (HTTP ${status})` : "";
    return `The comparison service is not available right now${code}. Please try again later or contact the administrators.`;
  }

  /** The `error` of the JSON body, with or without `success` (the gateway's 503 has none); null if it is not JSON. */
  private async serverMessage(body: unknown): Promise<string | null> {
    let parsed: unknown = body;
    try {
      if (body instanceof Blob) {
        parsed = JSON.parse(await body.text());
      } else if (typeof body === "string") {
        parsed = JSON.parse(body);
      }
    } catch {
      return null;
    }
    // Angular's own object for a 200 whose body is not JSON: { error: SyntaxError, text }.
    if (!parsed || typeof parsed !== "object" || (parsed as { error?: unknown }).error instanceof Error) {
      return null;
    }
    const value = (parsed as { error?: unknown; message?: unknown }).error ??
      (parsed as { message?: unknown }).message;
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    if (value && typeof value === "object" && typeof (value as { message?: unknown }).message === "string") {
      return (value as { message: string }).message;
    }
    return null;
  }

  private unwrap<T>(response: DsdApiResponse<T>): T {
    if (!response || response.success === false || response.data === undefined) {
      throw new Error(response?.error || "Unexpected response from the server.");
    }
    return response.data;
  }

  private safeForFileName(name: string | null | undefined, fallback: string): string {
    const clean = (name || "")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .replace(/^[._]+|[._]+$/g, "")
      .slice(0, 60);
    return clean || fallback;
  }
}
