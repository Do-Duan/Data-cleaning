import logging
import time

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("data12.worker")


def main() -> None:
    logger.info("Worker skeleton started; job polling will be added with the job queue implementation.")
    while True:
        time.sleep(60)


if __name__ == "__main__":
    main()
