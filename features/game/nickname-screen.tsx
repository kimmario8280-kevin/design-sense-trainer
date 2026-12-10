"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateNickname } from "@/features/player";

export function NicknameScreen({ recent, onEnter }: { recent: string[]; onEnter: (nickname: string) => void }) {
  const [name, setName] = useState("");
  const error = validateNickname(name);

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-4xl font-semibold tracking-tight">설계 감각 트레이너</h1>
        <p className="text-muted-foreground">그리기와 눈대중으로 길이 감각을 기르고, 직급을 올려 보세요.</p>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!error) onEnter(name);
        }}
      >
        <Label htmlFor="nickname">별명</Label>
        <Input
          id="nickname"
          autoFocus
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={name.length > 0 && error !== null}
          aria-describedby="nickname-help"
          placeholder="2–10자, 공백 없이"
        />
        <p id="nickname-help" role={name.length > 0 && error ? "alert" : undefined} className={name.length > 0 && error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {error ?? "사용할 수 있는 별명입니다."}
        </p>
        <Button type="submit" size="lg" disabled={error !== null}>
          시작
        </Button>
      </form>

      {recent.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">최근 사용한 별명</p>
          <div className="flex flex-wrap gap-2">
            {recent.map((n) => (
              <Button key={n} variant="outline" onClick={() => onEnter(n)}>
                {n}
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
