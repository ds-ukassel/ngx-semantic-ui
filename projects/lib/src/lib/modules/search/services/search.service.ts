import {computed, signal} from "@angular/core";
import { Util } from "../../../misc/util/internal";
import { LookupFn, LookupFnResult, FilterFn } from "../helpers/lookup-fn";

type ICachedArray<T> = Record<string, T[]>;

export class SearchService<T, U> {
    // Stores the available options.
    public readonly options = signal<T[]>([]);
    // Converts a query string into an array of options. Must be a function returning a promise.
    public readonly optionsLookup = signal<LookupFn<T, U> | undefined>(undefined);
    // Field that options are searched & displayed on.
    public readonly optionsField = signal<string | undefined>(undefined);
    // Filters a list of options.
    public optionsFilter:FilterFn<T>;

    public setOptions(options:T[]):void {
        this.options.set(options || []);
        // We cannot use both local & remote options simultaneously.
        this.optionsLookup.set(undefined);
        // Reset entire service with new options.
        this.reset();
    }

    public setOptionsLookup(lookupFn:LookupFn<T, U> | undefined):void {
        this.optionsLookup.set(lookupFn);
        // As before, cannot use local & remote options simultaneously.
        this.options.set([]);
        this.reset();
    }

    public readonly hasItemLookup = computed(() => !!this.optionsLookup() && this.optionsLookup()!.length === 2);

    public setOptionsField(field:string | undefined):void {
        this.optionsField.set(field);
        // We need to reset otherwise we would now be showing invalid search results.
        this.reset();
    }

    // Stores the results of the query.
    public readonly results = signal<T[]>([]);
    // Cache of results, indexed by query.
    private _resultsCache!:ICachedArray<T>;

    public readonly query = signal("");
    // Allows the query to be empty when the options change.
    public resetQueryOnChange:boolean;
    // Allows the empty query to produce results.
    public allowEmptyQuery:boolean;
    // How long to delay the search for when using updateQueryDelayed. Stored in ms.
    public searchDelay:number;
    // Stores the search timeout handle so we can cancel it.
    private _searchDelayTimeout!:number;
    // Provides 'loading' functionality.
    public readonly isSearching = signal(false);

    constructor(allowEmptyQuery = false) {
        this.optionsFilter = (os, _q) => {
            // Convert the query string to a RegExp.
            const regex = this.toRegex(this.query());

            if (regex instanceof RegExp) {
                // Only update the results if the query was valid regex.
                // This avoids the results suddenly becoming empty if an invalid regex string is inputted.
                return os
                    // Filter on the options with a string match on the field we are testing.
                    .filter(o => Util.Object.readValue<T, string>(o, this.optionsField())
                        .toString()
                        .match(regex));
            }

            // Don't update since it wasn't a valid regex.
            return false;
        };

        // Set default values and reset.
        this.allowEmptyQuery = allowEmptyQuery;
        this.query.set("");
        this.resetQueryOnChange = true;
        this.searchDelay = 0;
        this.reset();
    }

    // Updates the query after the specified search delay.
    public updateQueryDelayed(query:string, callback:(err?:Error) => void = () => {}):void {
        this.query.set(query);

        clearTimeout(this._searchDelayTimeout);
        this._searchDelayTimeout = window.setTimeout(
            () => {
                this.updateQuery(query, callback);
            },
            this.searchDelay
        );
    }

    // Updates the current search query.
    public updateQuery(query:string, callback:(err?:Error) => void = () => {}):void {
        this.query.set(query);

        if (this.query() === "" && !this.allowEmptyQuery) {
            // Don't update if the new query is empty (and we don't allow empty queries).
            // Don't reset so that when animating closed we don't get a judder.
            return callback();
        }

        if (Object.prototype.hasOwnProperty.call(this._resultsCache, this.query())) {
            // If the query is already cached, make use of it.
            this.results.set(this._resultsCache[this.query()]);

            return callback();
        }

        const optionsLookup = this.optionsLookup();
        if (optionsLookup) {
            this.isSearching.set(true);

            // Call the options lookup without a this context.
            const queryLookup = optionsLookup.call(undefined, this.query()) as LookupFnResult<T[]>;

            queryLookup
                .then(results => {
                    this.isSearching.set(false);

                    this.updateResults(results);
                    return callback();
                })
                .catch(error => {
                    // Unset 'loading' state, and throw the returned error without updating the results.
                    this.isSearching.set(false);
                    return callback(error);
                });

            return;
        }

        const filtered = this.optionsFilter.call(undefined, this.options(), this.query());
        if (filtered) {
            this.updateResults(filtered);
        }
        return callback();
    }

    // Updates & caches the new set of results.
    private updateResults(results:T[]):void {
        this._resultsCache[this.query()] = results;
        this.results.set(results);
    }

       public initialLookup(initial:U):LookupFnResult<T>;
       public initialLookup(initial:U[]):LookupFnResult<T[]>;
       public initialLookup(initial:U | U[]):LookupFnResult<T> | LookupFnResult<T[]> {
        if (initial instanceof Array) {
            return (this.optionsLookup() as LookupFn<T, U[]>)(undefined, initial) as LookupFnResult<T[]>;
        }
        return (this.optionsLookup() as LookupFn<T, U>)(undefined, initial) as LookupFnResult<T>;
    }

    // Converts a query string to regex without throwing an error.
    private toRegex(query:string):RegExp | string {
        try {
            return new RegExp(query, "i");
        } catch {
            return query;
        }
    }

    // Generates HTML for highlighted match text.
    public highlightMatches(text:string, query:string):string {
        const regex = this.toRegex(query);
        if (regex instanceof RegExp) {
            return text.replace(regex, match => `<b>${match}</b>`);
        }
        return text;
    }

    // Resets the search back to a pristine state.
    private reset():void {
        this.results.set([]);
        this._resultsCache = {};
        this.isSearching.set(false);
        if (this.resetQueryOnChange || !this.query()) {
            this.updateQuery("");
        } else {
            this.updateQuery(this.query());
        }
    }
}
