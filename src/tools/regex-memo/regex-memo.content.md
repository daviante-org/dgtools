### Normal characters

Expression | Description
:--|:--
`.` or `[^\n\r\u2028\u2029]` | any character *excluding* line terminators (`\n`, `\r`, `\u2028`, `\u2029`)
`[A-Za-z]` | alphabet
`[a-z]` | lowercase alphabet
`[A-Z]` | uppercase alphabet
`\d` or `[0-9]` | digit
`\D` or `[^0-9]` | non-digit
`_` | underscore
`\w` or `[A-Za-z0-9_]` | alphabet, digit or underscore
`\W` or `[^A-Za-z0-9_]` | inverse of `\w`
`\S` | inverse of `\s`

### Whitespace characters

Expression | Description
:--|:--
` ` | space
`\t` | tab
`\n` | newline (line feed)
`\r` | carriage return
`\f` | form feed
`\v` | vertical tab
`\s` | whitespace character (space, `\t`, `\n`, `\r`, `\f`, `\v`, `\u00a0`, `\u2028`, `\u2029`, and Unicode spaces)

### Character set

Expression | Description
:--|:--
`[xyz]` | either `x`, `y` or `z`
`[^xyz]` | neither `x`, `y` nor `z`
`[1-3]` | either `1`, `2` or `3`
`[^1-3]` | neither `1`, `2` nor `3`

- Think of a character set as an `OR` operation on the single characters that are enclosed between the square brackets.
- Use `^` after the opening `[` to “negate” the character set.
- Within a character set, `.` means a literal period.

### Characters that require escaping

#### Outside a character set

Expression | Description
:--|:--
`\.` | period
`\^` | caret
`\$` | dollar sign
`\|` | pipe
`\\` | back slash
`\/` | forward slash
`\(` | opening bracket
`\)` | closing bracket
`\[` | opening square bracket
`\]` | closing square bracket
`\{` | opening curly bracket
`\}` | closing curly bracket

#### Inside a character set

Expression | Description
:--|:--
`\\` | back slash
`\]` | closing square bracket

- A `^` must be escaped only if it occurs immediately after the opening `[` of the character set.
- A `-` defines a character range whenever it occurs between any two characters; escape it (`\-`) or place it at the very start or end of `[...]` to match a literal hyphen.

### Quantifiers

Expression | Description
:--|:--
`{2}` | exactly 2
`{2,}` | at least 2
`{2,7}` | at least 2 but no more than 7
`*` | 0 or more
`+` | 1 or more
`?` | exactly 0 or 1

- The quantifier goes *after* the expression to be quantified.

### Boundaries

Expression | Description
:--|:--
`^` | start of string
`$` | end of string
`\b` | word boundary

- How word boundary matching works:
    - At the beginning of the string if the first character is `\w`.
    - Between two adjacent characters within the string, if one character is `\w` and the other is `\W` (either `\w` followed by `\W`, or `\W` followed by `\w`).
    - At the end of the string if the last character is `\w`.

### Matching

<table>
<thead>
<tr>
<th>Expression</th>
<th>Description</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>foo|bar</code></td>
<td>match either <code>foo</code> or <code>bar</code></td>
</tr>
<tr>
<td><code>foo(?=bar)</code></td>
<td>match <code>foo</code> if it’s before <code>bar</code></td>
</tr>
<tr>
<td><code>foo(?!bar)</code></td>
<td>match <code>foo</code> if it’s <em>not</em> before <code>bar</code></td>
</tr>
<tr>
<td><code>(?&lt;=bar)foo</code></td>
<td>match <code>foo</code> if it’s after <code>bar</code></td>
</tr>
<tr>
<td><code>(?&lt;!bar)foo</code></td>
<td>match <code>foo</code> if it’s <em>not</em> after <code>bar</code></td>
</tr>
</tbody>
</table>

### Grouping and capturing

Expression | Description
:--|:--
`(foo)` | capturing group; match and capture `foo`
`(?:foo)` | non-capturing group; match `foo` but *without* capturing `foo`
`(foo)bar\1` | `\1` is a backreference to the 1st capturing group; match `foobarfoo`

- Capturing groups are relevant in the following methods:
    - `regexp.exec(string)`
    - `string.match(regexp)`
    - `string.matchAll(regexp)`
    - `string.replace(regexp, replacementOrCallback)` / `string.replaceAll(regexp, replacementOrCallback)`
    - `string.split(regexp)` (captured group values are spliced into the returned array)
- `\N` is a backreference to the `Nth` capturing group. Capturing groups are numbered starting from 1.

## References and tools

- [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_Expressions)
- [RegExplained](https://leaverou.github.io/regexplained/)
