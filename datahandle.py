# gonna convert this to a real db soon for now its just a randma file

def addUsers(username, password, colorTheme):
    with open("users.txt", "a") as f:
        f.write(f"{username},{password},{colorTheme}\n")


def checkUser(username, password):
    with open("users.txt", "r") as f:
        users = f.read().split("\n")
        for user in users:
            if user.split(",")[0] == username:
                if user.split(",")[1] == password:
                    return True
                else:
                    return False
    return False
