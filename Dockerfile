# The app's Dockerfile: one file for both versions. The folder at the end of the build command, v1 or v2,
# is what goes into the image:   docker build -t <name>:<tag> -f Dockerfile <folder>
# Seven lines. Fill in every <...>; step S2a in the chat says what each line is for.

# 1. The image to start from (decision 2.1)
FROM <image>:<tag>

# 2. The folder inside the image where the app lives; the lines after it run there
WORKDIR <folder in the image>

# 3. First only the two package lists, package.json and package-lock.json
COPY <files> <folder in the image>

# 4. Install the packages, at build time
RUN <command at build time>

# 5. The rest of the app's code
COPY . .

# 6. A setting for every container of this image. Leave it as a comment for now: decision 2.2
# ENV <VAR>=<value>

# 7. The command that starts the app, in the list form: every word in quotes
CMD ["<program>", "<argument>"]
