import { cache } from "react";
import { getLibraryPage } from "@/lib/server-actions/library-actions";

// The toolbar's count and the results share one search per request, as long as
// both pass the same filters object.
export const loadLibraryPage = cache(getLibraryPage);
