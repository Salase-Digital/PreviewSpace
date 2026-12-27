from merged_pr import merged_pr

COMMIT = "a" * 40


def pull(number, merged_at="2026-12-27T00:00:00Z", base="main", commit=COMMIT):
    return {"number": number, "merged_at": merged_at, "base": {"ref": base}, "merge_commit_sha": commit}


def test_only_the_pr_that_this_commit_merged():
    others = [pull(1, merged_at=None), pull(2, base="dev-lars"), pull(3, commit="b" * 40)]
    assert merged_pr(COMMIT, others + [pull(41)]) == 41
    assert merged_pr(COMMIT, others) is None
